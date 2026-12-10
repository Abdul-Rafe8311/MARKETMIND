# 10. Max: margin, PDF and price watch

As a seller serious about a product, I want to know what I'd earn, share the report, and hear when prices move.

- [x] Profit per sale is stored in its own table, which the database only lets Max users read
- [x] Max users can download a finished report as a PDF
- [x] Max users can watch up to 10 products; the first check runs straight away
- [x] A daily job records each watched product's prices, and one failure never stops the rest
- [x] The job refuses anyone without `CRON_SECRET`
- [x] The report charts the median price; the dashboard lists how each watched product has moved
- [x] Free and Pro users get a 403 from the PDF and watch routes, and see an offer instead
- [x] Watches pause if someone leaves Max, and resume if they return
