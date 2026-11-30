package main

import (
	"net/http/httptest"
	"testing"
)

func TestRequestBaseFollowsTheReverseProxy(t *testing.T) {
	cases := []struct {
		host    string
		headers map[string]string
		want    string
	}{
		{"192.168.1.5:16384", nil, "http://192.168.1.5:16384"},
		{"127.0.0.1:16384", map[string]string{"X-Forwarded-Proto": "https", "X-Forwarded-Host": "tasks.example.com"}, "https://tasks.example.com"},
		{"app:16384", map[string]string{"X-Forwarded-Proto": "https", "X-Forwarded-Host": "example.com", "X-Forwarded-Prefix": "/checkthat/"}, "https://example.com/checkthat"},
		{"app:16384", map[string]string{"X-Forwarded-Host": "evil'; rm -rf ~"}, "http://app:16384"},
		{"bad'host", nil, "http://localhost"},
	}
	for _, c := range cases {
		r := httptest.NewRequest("GET", "/desktop/install", nil)
		r.Host = c.host
		for k, v := range c.headers {
			r.Header.Set(k, v)
		}
		if got := requestBase(r); got != c.want {
			t.Errorf("requestBase(%q, %v) = %q, want %q", c.host, c.headers, got, c.want)
		}
	}
}

func TestPortComesFromTheEnvironment(t *testing.T) {
	t.Setenv("CHECKTHAT_PORT", "8080")
	t.Setenv("CHECKTHAT_ADDR", "")
	if listenAddr() != ":8080" || serverURL() != "http://127.0.0.1:8080" {
		t.Fatalf("got %q and %q", listenAddr(), serverURL())
	}
}
