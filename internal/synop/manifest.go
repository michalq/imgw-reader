package synop

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"time"
)

// ManifestEntry describes a single file that was successfully downloaded.
type ManifestEntry struct {
	Url          string    `json:"url"`
	File         string    `json:"file"`
	Size         int64     `json:"size"`
	DownloadedAt time.Time `json:"downloaded_at"`
}

// Manifest keeps track of already downloaded files, keyed by source URL.
type Manifest struct {
	path  string
	Files map[string]ManifestEntry `json:"files"`
}

// LoadManifest reads manifest from path. Missing file results in an empty manifest.
func LoadManifest(path string) (*Manifest, error) {
	m := &Manifest{path: path, Files: map[string]ManifestEntry{}}
	data, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return m, nil
	}
	if err != nil {
		return nil, fmt.Errorf("reading manifest %s: %w", path, err)
	}
	if err := json.Unmarshal(data, m); err != nil {
		return nil, fmt.Errorf("parsing manifest %s: %w", path, err)
	}
	if m.Files == nil {
		m.Files = map[string]ManifestEntry{}
	}
	return m, nil
}

func (m *Manifest) Has(url string) bool {
	_, ok := m.Files[url]
	return ok
}

// Add records entry and persists the manifest to disk.
func (m *Manifest) Add(entry ManifestEntry) error {
	m.Files[entry.Url] = entry
	return m.Save()
}

// Save writes the manifest atomically (temp file + rename).
func (m *Manifest) Save() error {
	data, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		return fmt.Errorf("encoding manifest: %w", err)
	}
	tmp, err := os.CreateTemp(filepath.Dir(m.path), ".manifest-*.json")
	if err != nil {
		return fmt.Errorf("creating temp manifest: %w", err)
	}
	defer os.Remove(tmp.Name())
	if _, err := tmp.Write(data); err != nil {
		tmp.Close()
		return fmt.Errorf("writing manifest: %w", err)
	}
	if err := tmp.Close(); err != nil {
		return fmt.Errorf("closing manifest: %w", err)
	}
	if err := os.Rename(tmp.Name(), m.path); err != nil {
		return fmt.Errorf("renaming manifest: %w", err)
	}
	return nil
}
