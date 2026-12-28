import dayjs from "dayjs";

const PRICE = '#,##0.00 "₾"';
const DATE = 'dd/mm/yyyy hh:mm';

const border = { borderStyle: 'thin', borderColor: '#bfbfbf', alignVertical: 'center' };

const cellValue = (value, type) => {
    if (value === null || value === undefined || value === '') return { value: null };
    if (type === 'number') return { value: Number(value), type: Number, align: 'center' };
    if (type === 'price') return { value: Number(value), type: Number, format: PRICE };
    if (type === 'date') {
        // Excel-ის თარიღს დროის სარტყელი არ აქვს, ამიტომ ადგილობრივი დრო იწერება
        const date = dayjs(value);
        return { value: date.add(date.utcOffset(), 'minute').toDate(), type: Date, format: DATE };
    }
    // ტექსტად, რომ კოდი ან ტელეფონი რიცხვად არ გადაიქცეს
    return { value: String(value), type: String, format: '@' };
};

const headerCell = ({ title }) => ({ value: title, ...border, wrap: true, fontWeight: 'bold', backgroundColor: '#eef3ff', height: 32 });

const dataCell = ({ title, width, value, type, ...style }, row, index) => ({ ...border, ...cellValue(value(row, index), type), ...style });

/** ბეჭდვისას ყველა სვეტი A4-ის სიგანეზე ეტევა და სათაური ყოველ ფურცელზე მეორდება */
const printSetup = {
    files: {
        transform: {
            'xl/worksheets/sheet{id}.xml': {
                transform: (xml) => xml
                    .replace('<dimension ', '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ')
                    .replace(/<pageSetup [^>]*(orientation="\w+")[^>]*>/, '<pageSetup paperSize="9" $1 fitToWidth="1" fitToHeight="0"/>'),
            },
            'xl/workbook.xml': {
                transform: (xml, sheets) => {
                    const titles = sheets.map(({ sheet }, index) => (
                        `<definedName name="_xlnm.Print_Titles" localSheetId="${index}">'${sheet}'!$1:$1</definedName>`
                    )).join('');
                    return xml.includes('<definedNames/>')
                        ? xml.replace('<definedNames/>', `<definedNames>${titles}</definedNames>`)
                        : xml.replace('</definedNames>', `${titles}</definedNames>`);
                },
            },
        },
    },
};

/**
 * Excel ფაილის გადმოწერა.
 * sheets: [{ name, rows, landscape, columns: [{ title, width, value: (row, index) => …, type: 'number' | 'price' | 'date', ...სტილი }] }]
 */
const exportExcel = async (fileName, sheets) => {
    // ბიბლიოთეკა მხოლოდ გადმოწერისას იტვირთება
    const { default: writeExcelFile } = await import('write-excel-file/browser');

    await writeExcelFile(
        sheets.map(({ name, rows, columns, landscape }) => ({
            sheet: name,
            data: [
                columns.map(headerCell),
                ...rows.map((row, index) => columns.map((column) => dataCell(column, row, index))),
            ],
            columns: columns.map(({ width }) => ({ width })),
            orientation: landscape ? 'landscape' : 'portrait',
            stickyRowsCount: 1,
            autoFilter: { from: { row: 1, column: 1 }, to: { row: rows.length + 1, column: columns.length } },
        })),
        { fontFamily: 'Calibri', fontSize: 11, features: [printSetup] },
    ).toFile(`${fileName.replace(/[\\/:*?"<>|]/g, '-')}.xlsx`);
};

export default exportExcel;
