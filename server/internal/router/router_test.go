package router

import "testing"

func TestIsSPARoute(t *testing.T) {
	cases := map[string]bool{
		"/":                    true,
		"/posts":               true,
		"/posts/":              true,
		"/zone/abc":            true,
		"/zone/abc/post/12":    true,
		"/editor/5":            true,
		"/this-does-not-exist": false,
		"/zone/abc/def":        false,
		"/posts/extra":         false,
		"/api/unknown":         false,
		"/article":             false,
	}
	for path, want := range cases {
		if got := isSPARoute(path); got != want {
			t.Errorf("isSPARoute(%q) = %v, want %v", path, got, want)
		}
	}
}
