@echo off
rem START or STOP Services
rem ----------------------------------
rem Check if argument is STOP or START

if not ""%1"" == ""START"" goto stop

if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\hypersonic\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\server\hsql-sample-database\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\ingres\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\ingres\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\mysql\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\mysql\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\postgresql\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\postgresql\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\apache\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\apache\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\openoffice\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\openoffice\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\apache-tomcat\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\apache-tomcat\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\resin\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\resin\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\jetty\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\jetty\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\subversion\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\subversion\scripts\ctl.bat START)
rem RUBY_APPLICATION_START
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\lucene\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\lucene\scripts\ctl.bat START)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\third_application\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\third_application\scripts\ctl.bat START)
goto end

:stop
echo "Stopping services ..."
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\third_application\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\third_application\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\lucene\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\lucene\scripts\ctl.bat STOP)
rem RUBY_APPLICATION_STOP
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\subversion\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\subversion\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\jetty\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\jetty\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\hypersonic\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\server\hsql-sample-database\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\resin\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\resin\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\apache-tomcat\scripts\ctl.bat (start /MIN /B /WAIT C:\Users\EMMANUEL\Desktop\XAMPPAJS\apache-tomcat\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\openoffice\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\openoffice\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\apache\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\apache\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\ingres\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\ingres\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\mysql\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\mysql\scripts\ctl.bat STOP)
if exist C:\Users\EMMANUEL\Desktop\XAMPPAJS\postgresql\scripts\ctl.bat (start /MIN /B C:\Users\EMMANUEL\Desktop\XAMPPAJS\postgresql\scripts\ctl.bat STOP)

:end

