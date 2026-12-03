@echo off
set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
set "PATH=%JAVA_HOME%\bin;%PATH%"
echo JAVA_HOME set to: %JAVA_HOME%
java -version
cd /d c:\Users\amitk\Desktop\Projects\ISA\expensy\frontend\android
call gradlew.bat assembleDebug
