// Keep the original Node build command available for packaging scripts.
require('node:child_process').execFileSync('python3',[require('node:path').join(__dirname,'booklet.py')],{stdio:'inherit'})
