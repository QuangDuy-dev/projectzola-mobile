@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========================================================
echo       DONG GOI STANDALONE RELEASE APK CHO ZOLA MOBILE
echo ========================================================
echo.

echo [1/3] Kiem tra cu phap TypeScript...
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo [LOI] Code giao dien dang co loi TypeScript, khong the build APK.
    pause
    exit /b %errorlevel%
)

echo.
echo [2/3] Tu dong cau hinh Android SDK & chay Gradle assembleRelease...
if not exist "android\local.properties" (
    if exist "%LOCALAPPDATA%\Android\Sdk" (
        echo sdk.dir=%LOCALAPPDATA:\=/%/Android/Sdk> android\local.properties
        echo Da tu dong tao file android\local.properties
    )
)

cd android
call gradlew.bat assembleRelease
cd ..

if exist "android\app\build\outputs\apk\release\app-release.apk" (
    echo.
    echo ========================================================
    echo   DONG GOI THANH CONG!
    echo   Duong dan APK:
    echo   %~dp0android\app\build\outputs\apk\release\app-release.apk
    echo ========================================================
    echo.
    echo [3/3] Kiem tra thiet bi Android qua ADB...
    adb devices
    echo.
    set /p install_apk="Ban co muon cai dat ngay vao dien thoai? (Y/N, Enter = Y): "
    if "%install_apk%"=="" set install_apk=y
    if /i "%install_apk%"=="y" (
        echo Dang cai dat APK vao dien thoai...
        adb install -r android\app\build\outputs\apk\release\app-release.apk
        if %errorlevel% equ 0 (
            echo Cai dat thanh cong tren dien thoai!
        )
    )
) else (
    echo.
    echo [LOI] Khong tim thay file APK sau khi build.
)

echo.
pause
