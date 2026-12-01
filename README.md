# Hugi report reader | Shannon SARIF 2.1.0
This small reader extracts the finding ID, category, and source location from supported Shannon SARIF 2.1.0 reports. It preserves an undeclared severity separately from the SARIF level. The input included here is fictional. No scanner, credentials or service are required.

From the extracted directory with Node 24, run:

    node --test qa/shannon.test.cjs qa/json.test.cjs
    node -e "const fs=require('node:fs');const read=require('./web/hugi-shannon.js');console.log(read(fs.readFileSync('ejemplo/02-shannon.sarif','utf8')))"

For a reviewer: Which field would you use for prioritization? Which fact would you still need before assigning a finding? Record the case where the result helped or misled you. Ask permission before quoting feedback.

Licensed under the [MIT License](LICENSE).
