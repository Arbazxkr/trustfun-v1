import Decimal from 'decimal.js';

// ---- Constants & Helpers ----

const stringNumberRegex = /(-?)([\d,_]*)\.?(\d*)/;

const userLocale =
    typeof window !== 'undefined'
        ? navigator.languages && navigator.languages.length
            ? navigator.languages[0]
            : navigator.language
        : 'en-US';

export const detectedSeparator = new Intl.NumberFormat(userLocale, {
    style: 'decimal'
})
    .format(1.1)
    .substring(1, 2);

export const numberFormatter = new Intl.NumberFormat(userLocale, {
    style: 'decimal',
    useGrouping: false,
    minimumFractionDigits: 0,
    maximumFractionDigits: 12
});

const subscriptNumbers = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];

function toSubscript(number) {
    return number
        .toString()
        .split('')
        .map((digit) => subscriptNumbers[parseInt(digit, 10)])
        .join('');
}

export const trimTrailZero = (numberStr) => {
    if (!numberStr || !numberStr.includes('.')) return numberStr;
    const splitNum = numberStr.split('.');
    while (splitNum[1][splitNum[1].length - 1] === '0') splitNum[1] = splitNum[1].slice(0, -1);
    return splitNum[1].length ? `${splitNum[0]}.${splitNum[1]}` : splitNum[0];
};

function formatSmallNumberWithFixed(number, fixedDigits) {
    const [base, exponent] = number.toExponential().split('e');
    const baseFixed = parseFloat(base).toFixed(fixedDigits);
    return parseFloat(`${baseFixed}e${exponent}`);
}

function formatWithAbbreviation(value, numDecimals) {
    const thresholds = [
        { sign: 'T', value: 1e12 },
        { sign: 'B', value: 1e9 },
        { sign: 'M', value: 1e6 },
        { sign: 'K', value: 1e3 }
    ];
    for (let i = 0; i < thresholds.length; i++) {
        if (value >= thresholds[i].value) {
            const abbreviatedValue = trimTrailZero((value / thresholds[i].value).toFixed(numDecimals));
            return `${abbreviatedValue}${thresholds[i].sign}`;
        }
    }
    return trimTrailZero(value.toFixed(numDecimals)) || '';
}

// Function to transform decimal trailing zeroes to exponent
function decimalTrailingZeroesToExponent(formattedCurrency, maximumDecimalTrailingZeroes) {
    const decimalTrailingZeroesPattern = new RegExp(`(\\.|,)(0{${maximumDecimalTrailingZeroes + 1},})(?=[1-9]?)`);
    return formattedCurrency.replace(
        decimalTrailingZeroesPattern,
        (_match, separator, decimalTrailingZeroes) => `${separator}0${toSubscript(decimalTrailingZeroes.length)}`
    );
}

function formatCurrencyOverride(formattedCurrency, maximumDecimalTrailingZeroes) {
    if (typeof maximumDecimalTrailingZeroes !== 'undefined') {
        formattedCurrency = decimalTrailingZeroesToExponent(formattedCurrency, maximumDecimalTrailingZeroes);
    }
    return formattedCurrency;
}

function generateIntlNumberFormatter(symbol, abbreviated, numDecimals = 2) {
    const params = {
        style: 'decimal',
        useGrouping: true,
        minimumFractionDigits: 0,
        maximumFractionDigits: numDecimals
    };
    const formatter = new Intl.NumberFormat(userLocale, params);

    return {
        format: (value) => {
            let formattedValue = formatter.format(value);
            if (abbreviated) {
                const matches = formatWithAbbreviation(value, numDecimals).match(/^(\d+(?:\.\d+)?)([TBMK]?)$/);
                if (matches) {
                    const [, numericPart, sign] = matches;
                    formattedValue = `${formatter.format(parseFloat(numericPart))}${sign}`;
                }
            }
            return symbol ? `${symbol}${formattedValue}` : formattedValue;
        }
    };
}

/**
 * Main Format Currency Function (Raydium Port)
 * 
 * @example
 * formatCurrency(1.83, { noDecimal: true }) // '2'
 * formatCurrency(0.00000000089912, {maximumDecimalTrailingZeroes: 5}) // result is '0.0₉8991';
 */
export function formatCurrency(amount, params = {}) {
    const { noDecimal = false, symbol, abbreviated = false, decimalPlaces, maximumDecimalTrailingZeroes } = params;
    if (!amount && amount !== 0) {
        return symbol ? `${symbol}0` : '0';
    }

    // Handle Decimal.js or string input
    const amountStr = String(amount).replace(/,/gi, '');
    const amountDecimal = new Decimal(amountStr);
    const amountNumber = amountDecimal.toNumber();

    const currencyFormatterNoDecimal = generateIntlNumberFormatter(symbol, abbreviated, 0);

    if (noDecimal === true && amountNumber > 1) {
        return formatCurrencyOverride(currencyFormatterNoDecimal.format(amountNumber));
    }
    if (Object.prototype.hasOwnProperty.call(params, 'decimalPlaces')) {
        const currencyFormatterCustom = generateIntlNumberFormatter(symbol, abbreviated, decimalPlaces);
        return formatCurrencyOverride(currencyFormatterCustom.format(amountNumber), maximumDecimalTrailingZeroes);
    }

    if (amountNumber === 0.0) {
        return amountNumber.toFixed(0);
    } else if (amountNumber >= 1000) {
        // Large, show no decimal value
        return formatCurrencyOverride(currencyFormatterNoDecimal.format(amountNumber));
    } else if (amountNumber >= 50 && amountNumber < 1000) {
        // Medium, show 3 fraction digits
        const currencyFormatterMedium = generateIntlNumberFormatter(symbol, abbreviated, 3);
        return formatCurrencyOverride(currencyFormatterMedium.format(amountNumber), maximumDecimalTrailingZeroes);
    } else if (amountNumber >= 0.000001 && amountNumber < 50) {
        // show 6 fraction digits
        const currencyFormatterSmall = generateIntlNumberFormatter(symbol, abbreviated, 6);
        return formatCurrencyOverride(currencyFormatterSmall.format(amountNumber), maximumDecimalTrailingZeroes);
    } else if (amountNumber < 1e-6) {
        // show 12 fraction digits
        const currencyFormatterVeryVerySmall = generateIntlNumberFormatter(symbol, abbreviated, 12);
        return formatCurrencyOverride(
            currencyFormatterVeryVerySmall.format(formatSmallNumberWithFixed(amountNumber, 3)),
            maximumDecimalTrailingZeroes
        );
    }
    return formatCurrencyOverride(currencyFormatterNoDecimal.format(amountNumber));
}
