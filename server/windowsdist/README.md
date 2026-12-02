The release workflow puts the widget for Windows here (`checkthat-windows.zip`, built
on Windows by `windows/packaging/pack.ps1`) before it builds the image, which copies
this folder and `windows/packaging/install.ps1` to `/usr/share/checkthat/windows`
(`CHECKTHAT_WINDOWS_DIR`, see `server/windows.go`). Images built without it (CI, a
local `docker build`) answer 404 on the `/windows/` endpoints.
