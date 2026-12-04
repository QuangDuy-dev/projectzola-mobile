@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
cd /d "%~dp0"
echo ========================================================
echo       QUY TRINH CAP NHAT GIAO DIEN (ZOLA MOBILE APP)
echo       Repo: https://github.com/QuangDuy-dev/projectzola-mobile
echo ========================================================
echo.

echo [1/4] Kiem tra loi va typecheck truoc khi day len...
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo [LOI] Code giao dien dang co loi TypeScript, khong the day len.
    echo Vui long sua loi truoc khi day len!
    pause
    exit /b %errorlevel%
)

echo -> Kiem tra Unit Test...
call npm test
if %errorlevel% neq 0 (
    echo.
    echo [LOI] Unit test that bai! Vui long kiem tra lai.
    pause
    exit /b %errorlevel%
)
echo -> Code sach va toan bo test deu PASS!
echo.

echo [2/4] Tuy chon dong goi Release APK
set /p build_choice="Ban co muon dong goi file APK Release luon khong? (Y/N, Enter = N): "
if /i "%build_choice%"=="y" (
    echo.
    echo Dang bat dau dong goi APK Release qua Gradle...
    if not exist "android\local.properties" (
        if exist "%LOCALAPPDATA%\Android\Sdk" (
            echo sdk.dir=%LOCALAPPDATA:\=/%/Android/Sdk> android\local.properties
        )
    )
    cd android
    call gradlew.bat assembleRelease
    cd ..
    if exist "android\app\build\outputs\apk\release\app-release.apk" (
        echo.
        echo ========================================================
        echo   DONG GOI APK THANH CONG!
        echo   File: android\app\build\outputs\apk\release\app-release.apk
        echo ========================================================
        echo.
        set /p install_choice="Ban co muon tu dong cai APK vao dien thoai dang cam USB? (Y/N, Enter = N): "
        if /i "%install_choice%"=="y" (
            adb install -r android\app\build\outputs\apk\release\app-release.apk
        )
    ) else (
        echo.
        echo [CANH BAO] Build APK gap su co, nhung ban van co the day code len GitHub.
    )
) else (
    echo -> Bo qua buoc dong goi APK.
)
echo.

echo [3/4] Chon nhanh lam viec va Commit code...

:: Lay ten nhanh hien tai
for /f "tokens=*" %%b in ('git branch --show-current') do set CURRENT_BRANCH=%%b

if "%CURRENT_BRANCH%"=="main" goto branch_setup_main
goto branch_setup_feature

:branch_setup_main
for /f "tokens=*" %%t in ('powershell -NoProfile -Command "Get-Date -Format 'yyyyMMdd-HHmm'"') do set TIMESTAMP=%%t
echo.
echo ========================================================
echo   [BAO VE NHANH GOC] Ban dang o tren nhanh 'main'.
echo   Nhanh 'main' da duoc bao ve (Chi Duy moi co quyen gop vao main).
echo   Thay doi se duoc day len mot NHANH RIENG de tao Pull Request!
echo ========================================================
echo.
set /p custom_branch="Nhap ten nhanh cua ban (vi du: dev-an, feature-login) [Enter = feature/ui-%TIMESTAMP%]: "
if "%custom_branch%"=="" set custom_branch=feature/ui-%TIMESTAMP%
set TARGET_BRANCH=%custom_branch%

echo Dang chuyen sang nhanh: %TARGET_BRANCH%...
git checkout -b "%TARGET_BRANCH%" 2>nul
if %errorlevel% neq 0 (
    git checkout "%TARGET_BRANCH%"
)
goto do_commit

:branch_setup_feature
set TARGET_BRANCH=%CURRENT_BRANCH%
echo Ban dang o tren nhanh: %CURRENT_BRANCH%
set /p change_branch="Ban co muon doi sang nhanh khac khong? (Y/N, Enter = N): "
if /i "%change_branch%"=="y" (
    set /p new_branch="Nhap ten nhanh moi: "
    if not "%new_branch%"=="" (
        set TARGET_BRANCH=%new_branch%
        git checkout -b "%new_branch%" 2>nul
        if %errorlevel% neq 0 git checkout "%new_branch%"
    )
)
goto do_commit

:do_commit
git status --porcelain > "%TEMP%\git_status.tmp"
for %%F in ("%TEMP%\git_status.tmp") do set STATUS_SIZE=%%~zF
del "%TEMP%\git_status.tmp" 2>nul

if "%STATUS_SIZE%"=="0" (
    echo -> Khong co file nao thay doi moi de commit.
) else (
    git add .
    set "commit_msg="
    set /p "commit_msg=Nhap ghi chu cho lan cap nhat (hoac an Enter): "
    if "!commit_msg!"=="" set "commit_msg=update: update mobile UI and features"
    git commit -m "!commit_msg!"
    if errorlevel 1 (
        echo.
        echo [LOI] git commit that bai! Vui long kiem tra lai.
        pause
        exit /b 1
    )
)

echo.
echo [4/4] Day len GitHub (nhanh: %TARGET_BRANCH%)...
git push -u origin "%TARGET_BRANCH%"
if %errorlevel% equ 0 (
    echo.
    echo ========================================================
    echo   DA DAY LEN GITHUB THANH CONG!
    echo   Nhanh: %TARGET_BRANCH%
    echo.
    echo   Link tao Pull Request de Duy kiem duyet va gop vao main:
    echo   https://github.com/QuangDuy-dev/projectzola-mobile/pull/new/%TARGET_BRANCH%
    echo ========================================================
    echo.
    set /p open_pr="Ban co muon mo trinh duyet de tao Pull Request ngay khong? (Y/N, Enter = Y): "
    if "%open_pr%"=="" set open_pr=y
    if /i "%open_pr%"=="y" (
        start https://github.com/QuangDuy-dev/projectzola-mobile/pull/new/%TARGET_BRANCH%
    )
) else (
    echo.
    echo [CHU Y] Day code that bai. Vui long kiem tra ket noi hoac quyen tren GitHub.
)
echo.
pause
