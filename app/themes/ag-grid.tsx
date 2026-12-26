import { themeQuartz } from "ag-grid-community";

export const fioriTheme = themeQuartz
  // Parameter bersama dan mode terang (default)
  .withParams({
    backgroundColor: "#ffffff",
    foregroundColor: "#1d2d3e",

    headerBackgroundColor: "#f5f8fc",
    headerTextColor: "#1d2d3e",
    headerFontSize: 13,
    headerFontWeight: 600,
    headerHeight: 38,

    rowHeight: 36,
    fontSize: 13,
    fontFamily: '"72", "72full", Arial, Helvetica, sans-serif',

    oddRowBackgroundColor: "#ecf8ff",

    borderColor: "#e5e8eb",
    wrapperBorder: false,
    columnBorder: false,

    rowHoverColor: "#e5f1fc",
    selectedRowBackgroundColor: "#d6eaff",

    checkboxCheckedBackgroundColor: "#0070f2",
    checkboxCheckedBorderColor: "#0070f2",

    cellHorizontalPaddingScale: 0.85,
  })
  // Hanya warna yang berubah di mode gelap
  .withParams(
    {
      browserColorScheme: "dark",
      backgroundColor: "#1d232a",
      foregroundColor: "#eaecee",
      headerBackgroundColor: "#232b33",
      headerTextColor: "#eaecee",
      oddRowBackgroundColor: "#202831",
      borderColor: "#333f4b",
      rowHoverColor: "#2a3642",
      selectedRowBackgroundColor: "#14344f",
    },
    "dark",
  );