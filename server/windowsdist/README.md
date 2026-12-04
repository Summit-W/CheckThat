The server image build (`server/Dockerfile`) copies `windows/packaging/install.ps1` in here,
and it is built into the binary. The program itself (`checkthat-windows.zip`) is not: the
server downloads it from the GitHub release of its version when a computer first asks for
it, and checks it against the SHA-256 the release workflow builds in (`main.windowsSHA256`,
see `server/windows.go`). Builds without that checksum (CI, a local `docker build`) answer
404 on the `/windows/` endpoints.
