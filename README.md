# Leah Li · Business Analytics

[View the portfolio](https://yueli0410.github.io/portfolio/)

Three projects explore college-town home sales, hotel demand during the 2026 World Cup and power reliability for data center siting. Four articles examine invoice totals, operating income, pricing and chart design. The photography collection contains five of my photographs.

## Viewing the site

Open `index.html` with the other files in the same directory. The charts and photographs work locally, with no build step or third-party scripts. External reports and citations require an internet connection.

## Reproducing the calculations

From the portfolio directory, use Python 3.10 or newer. The script uses only the standard library.

```sh
python verify.py
```

The checks read the housing summaries embedded in the page, execute the invoice query on the seven displayed rows, and reconcile the Starbucks figures in the financial table. They also check the published inputs used for hotel comparisons, power reliability, pricing and chart scales. They test arithmetic and consistency. The original source links and limitations appear on each page.

To rebuild the 18 city comparisons for all three scenarios, download the [original sales CSV from the report repository](https://github.com/YUELI0410/college-town-home-sales/blob/962a825f6144a72b73ded7bd7cf9c86812865185/data/college_town_home_sales.csv) and supply its local path.

```sh
python verify.py --sales path/to/college_town_home_sales.csv
```

The script reads only city, state, university and sale price. Each city is ranked by unrounded mean price within the same scenario. The website contains aggregate results only.

## Credits

The hotel and data center projects were team assignments. Each page identifies my role and separates the original work from portfolio extensions. The invoice example adapts seven lines of D. Chen’s [Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail) dataset under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coding assistance and editing are described in [the development log](AGENT_LOG.md).
