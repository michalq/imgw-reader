package synop

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"github.com/gocolly/colly/v2"
)

// DownloaderOptions configures SynopDataDownloader.
type DownloaderOptions struct {
	Debug bool
	// Delay between consecutive file downloads.
	Delay time.Duration
	// ManifestPath is a JSON file storing already downloaded files.
	// Defaults to <outFolder>/manifest.json.
	ManifestPath string
}

// SynopDataDownloader crawls baseUrl, collects all zip files from year folders and
// downloads them one by one, waiting opts.Delay between downloads. Files already
// present in the manifest are skipped.
func SynopDataDownloader(ctx context.Context, baseUrl, outFolder string, opts DownloaderOptions) error {
	if err := os.MkdirAll(outFolder, 0o755); err != nil {
		return fmt.Errorf("creating out folder: %w", err)
	}
	if opts.ManifestPath == "" {
		opts.ManifestPath = filepath.Join(outFolder, "manifest.json")
	}
	manifest, err := LoadManifest(opts.ManifestPath)
	if err != nil {
		return err
	}

	urls, errs := collectZipUrls(baseUrl)

	pending := make([]string, 0, len(urls))
	for _, u := range urls {
		if manifest.Has(u) {
			if opts.Debug {
				fmt.Println("Skipping (in manifest)", u)
			}
			continue
		}
		pending = append(pending, u)
	}
	if opts.Debug {
		fmt.Printf("Found %d files, %d already downloaded, %d to download\n", len(urls), len(urls)-len(pending), len(pending))
	}

	for i, fileUrl := range pending {
		if i > 0 && opts.Delay > 0 {
			select {
			case <-ctx.Done():
				return errors.Join(append(errs, ctx.Err())...)
			case <-time.After(opts.Delay):
			}
		}
		if opts.Debug {
			fmt.Printf("[%d/%d] Downloading %s\n", i+1, len(pending), fileUrl)
		}
		entry, err := downloadFile(ctx, fileUrl, outFolder)
		if err != nil {
			errs = append(errs, fmt.Errorf("download file %s error: %w", fileUrl, err))
			continue
		}
		if err := manifest.Add(entry); err != nil {
			return errors.Join(append(errs, fmt.Errorf("saving manifest: %w", err))...)
		}
	}

	return errors.Join(errs...)
}

// collectZipUrls returns unique zip URLs found in year folders under baseUrl.
func collectZipUrls(baseUrl string) ([]string, []error) {
	errs := make([]error, 0)
	urls := make([]string, 0)
	seen := map[string]bool{}
	c := colly.NewCollector()
	c.OnHTML(`td>a`, func(e *colly.HTMLElement) {
		folderUrl := e.Request.AbsoluteURL(e.Attr("href"))
		if !IsYearFolder(folderUrl) {
			return
		}
		data := colly.NewCollector()
		data.OnHTML("a", func(e *colly.HTMLElement) {
			fileUrl := e.Request.AbsoluteURL(e.Attr("href"))
			if isZip(fileUrl) && !seen[fileUrl] {
				seen[fileUrl] = true
				urls = append(urls, fileUrl)
			}
		})
		if err := data.Visit(folderUrl); err != nil {
			errs = append(errs, fmt.Errorf("visit %s error: %v", folderUrl, err))
		}
	})
	if err := c.Visit(baseUrl); err != nil {
		errs = append(errs, fmt.Errorf("visit %s error: %v", baseUrl, err))
	}
	return urls, errs
}

func isZip(fileUrl string) bool {
	splitted := strings.Split(fileUrl, ".")
	return splitted[len(splitted)-1] == "zip"
}

func IsYearFolder(fileUrl string) bool {
	if fileUrl[len(fileUrl)-1] == '/' {
		splitted := strings.Split(fileUrl, "/")
		rg := regexp.MustCompile(`^\d{4}(_\d{4})?$`)
		if rg.MatchString(splitted[len(splitted)-2]) {
			return true
		}
	}
	return false
}

func downloadFile(ctx context.Context, fileUrl, outFolder string) (ManifestEntry, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, fileUrl, nil)
	if err != nil {
		return ManifestEntry{}, fmt.Errorf("creating request: %w", err)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return ManifestEntry{}, fmt.Errorf("getting file: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return ManifestEntry{}, fmt.Errorf("bad status: %s", resp.Status)
	}

	filename := filepath.Base(fileUrl)
	target := filepath.Join(outFolder, filename)
	// Write to a temp file first so an interrupted download never leaves a partial zip.
	tmp, err := os.CreateTemp(outFolder, "."+filename+".*.part")
	if err != nil {
		return ManifestEntry{}, fmt.Errorf("creating file: %w", err)
	}
	defer os.Remove(tmp.Name())

	size, err := io.Copy(tmp, resp.Body)
	if err != nil {
		tmp.Close()
		return ManifestEntry{}, fmt.Errorf("copying file: %w", err)
	}
	if err := tmp.Close(); err != nil {
		return ManifestEntry{}, fmt.Errorf("closing file: %w", err)
	}
	if err := os.Rename(tmp.Name(), target); err != nil {
		return ManifestEntry{}, fmt.Errorf("renaming file: %w", err)
	}
	return ManifestEntry{
		Url:          fileUrl,
		File:         filename,
		Size:         size,
		DownloadedAt: time.Now().UTC(),
	}, nil
}
