package synop_test

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"
	"time"

	"github.com/michalq/imgw/internal/synop"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSynopDataDownloaderManifest(t *testing.T) {
	var zipHits atomic.Int32
	mux := http.NewServeMux()
	mux.HandleFunc("/synop/", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, `<table><tr><td><a href="2019/">2019/</a></td></tr></table>`)
	})
	mux.HandleFunc("/synop/2019/", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, `<a href="a.zip">a</a><a href="b.zip">b</a>`)
	})
	mux.HandleFunc("/synop/2019/a.zip", func(w http.ResponseWriter, r *http.Request) { zipHits.Add(1); fmt.Fprint(w, "aaa") })
	mux.HandleFunc("/synop/2019/b.zip", func(w http.ResponseWriter, r *http.Request) { zipHits.Add(1); fmt.Fprint(w, "bb") })
	srv := httptest.NewServer(mux)
	defer srv.Close()

	out := t.TempDir()
	opts := synop.DownloaderOptions{Delay: 200 * time.Millisecond}

	start := time.Now()
	require.NoError(t, synop.SynopDataDownloader(context.Background(), srv.URL+"/synop/", out, opts))
	assert.GreaterOrEqual(t, time.Since(start), 200*time.Millisecond)
	assert.Equal(t, int32(2), zipHits.Load())

	data, err := os.ReadFile(filepath.Join(out, "a.zip"))
	require.NoError(t, err)
	assert.Equal(t, "aaa", string(data))

	m, err := synop.LoadManifest(filepath.Join(out, "manifest.json"))
	require.NoError(t, err)
	assert.Len(t, m.Files, 2)

	// Second run should skip everything from the manifest.
	require.NoError(t, synop.SynopDataDownloader(context.Background(), srv.URL+"/synop/", out, opts))
	assert.Equal(t, int32(2), zipHits.Load())
}
