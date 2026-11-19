@echo off
chcp 65001 >nul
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

echo [3/4] Commit thay doi vao Git...
git add .
set /p commit_msg="Nhap ghi chu cho lan cap nhat (hoac an Enter): "
if "%commit_msg%"=="" set commit_msg=update: update mobile UI & features
git commit -m "%commit_msg%"

echo.
echo [4/4] Day len GitHub (origin main)...
git push origin main
if %errorlevel% equ 0 (
    echo.
    echo ========================================================
    echo   DA DAY LEN GITHUB THANH CONG!
    echo   Ban cua ban chi can chay "git pull" la co code moi nhat.
    echo ========================================================
) else (
    echo.
    echo [CHU Y] Day code that bai. Vui long kiem tra ket noi hoac quyen GitHub.
)
echo.
pause
