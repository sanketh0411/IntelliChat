
const pdf = require("pdf-parse");
const mammoth = require("mammoth");
const { parse } = require("csv-parse/sync");
const path = require("path");

const extractFileText = async (file) => {
    if (!file || !file.buffer) {
        throw new Error("No file uploaded.");
    }

    const extension = path.extname(file.originalname).toLowerCase();

    let extractedText = "";

    switch (extension) {
        case ".pdf": {
            const pdfData = await pdf(file.buffer);
            extractedText = pdfData.text;
            break;
        }

        case ".docx": {
            const result = await mammoth.extractRawText({
                buffer: file.buffer
            });

            extractedText = result.value;
            break;
        }

        case ".txt": {
            extractedText = file.buffer.toString("utf-8");
            break;
        }

        case ".csv": {
            const csvText = file.buffer.toString("utf-8");

            const records = parse(csvText, {
                skip_empty_lines: true,
                relax_column_count: true
            });

            extractedText = records
                .map(row => row.join(" | "))
                .join("\n");

            break;
        }

        default:
            throw new Error(
                "Unsupported file format. Upload PDF, DOCX, TXT, or CSV."
            );
    }

    extractedText = extractedText.trim();

    if (!extractedText) {
        throw new Error(
            "No readable text found in the uploaded file."
        );
    }

    // Limit extracted content to prevent excessively large AI requests.
    return extractedText.slice(0, 50000);
};

module.exports = extractFileText;
