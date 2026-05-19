const currencyFormatter = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

const form = document.getElementById("invoiceForm");
const tableBody = document.getElementById("productTableBody");
const addRowBtn = document.getElementById("addRowBtn");
const taxRateInput = document.getElementById("taxRate");
const discountInput = document.getElementById("discount");
const invoicePreview = document.getElementById("invoicePreview");
const modalInvoicePreview = document.getElementById("modalInvoicePreview");
const floatingGrandTotal = document.getElementById("floatingGrandTotal");
const draftStatus = document.getElementById("draftStatus");
const themeToggle = document.getElementById("themeToggle");
const toastElement = document.getElementById("appToast");
const toastMessage = document.getElementById("toastMessage");
const toast = bootstrap.Toast.getOrCreateInstance(toastElement, { delay: 2600 });

function money(value) {
    return `Rs ${currencyFormatter.format(Number(value) || 0)}`;
}

function textValue(id, fallback = "-") {
    const value = document.getElementById(id).value.trim();
    return value || fallback;
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function showToast(message, tone = "dark") {
    toastMessage.textContent = message;
    toastElement.className = `toast align-items-center text-bg-${tone} border-0`;
    toast.show();
}

function createRow(item = {}) {
    const row = document.createElement("tr");
    row.className = "product-row";
    row.innerHTML = `
        <td>
            <input class="form-control product-name required-field" type="text" placeholder="Website design" value="${escapeHtml(item.name || "")}">
        </td>
        <td>
            <input class="form-control product-qty required-field" type="number" min="1" step="1" value="${escapeHtml(item.qty || 1)}">
        </td>
        <td>
            <input class="form-control product-price required-field" type="number" min="0" step="0.01" value="${escapeHtml(item.price || "")}" placeholder="0.00">
        </td>
        <td>
            <span class="line-total">${money(0)}</span>
        </td>
        <td class="text-end">
            <button class="btn btn-outline-danger remove-row" type="button" title="Remove product">x</button>
        </td>
    `;
    tableBody.appendChild(row);
    updateInvoice();
}

function getItems() {
    return Array.from(tableBody.querySelectorAll(".product-row")).map((row) => {
        const name = row.querySelector(".product-name").value.trim();
        const qty = Math.max(Number(row.querySelector(".product-qty").value) || 0, 0);
        const price = Math.max(Number(row.querySelector(".product-price").value) || 0, 0);
        return {
            name,
            qty,
            price,
            total: qty * price
        };
    });
}

function calculateTotals() {
    const items = getItems();
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const taxRate = Math.max(Number(taxRateInput.value) || 0, 0);
    const discount = Math.max(Number(discountInput.value) || 0, 0);
    const tax = subtotal * (taxRate / 100);
    const grandTotal = Math.max(subtotal + tax - discount, 0);
    return { items, subtotal, taxRate, tax, discount, grandTotal };
}

function updateLineTotals() {
    tableBody.querySelectorAll(".product-row").forEach((row) => {
        const qty = Number(row.querySelector(".product-qty").value) || 0;
        const price = Number(row.querySelector(".product-price").value) || 0;
        row.querySelector(".line-total").textContent = money(qty * price);
    });
}

function buildPreviewMarkup() {
    const totals = calculateTotals();
    const initials = textValue("companyName", "IG")
        .split(/\s+/)
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
    const rows = totals.items.length
        ? totals.items.map((item) => `
            <tr>
                <td>${escapeHtml(item.name || "Product")}</td>
                <td>${item.qty || 0}</td>
                <td>${money(item.price)}</td>
                <td>${money(item.total)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="4" class="text-center text-muted py-4">No products added</td></tr>`;

    return `
        <div class="invoice-top">
            <div>
                <div class="brand-mark">${escapeHtml(initials || "IG")}</div>
                <h3>${escapeHtml(textValue("companyName", "Your Company"))}</h3>
                <p>${escapeHtml(textValue("companyAddress", "Company address"))}</p>
                <p>${escapeHtml(textValue("companyPhone", "Phone"))} | ${escapeHtml(textValue("companyEmail", "Email"))}</p>
            </div>
            <div class="invoice-meta">
                <h4>INVOICE</h4>
                <p><strong>No:</strong> ${escapeHtml(textValue("invoiceNumber", "INV-0001"))}</p>
                <p><strong>Date:</strong> ${escapeHtml(textValue("invoiceDate", new Date().toISOString().slice(0, 10)))}</p>
            </div>
        </div>
        <div class="invoice-parties">
            <div>
                <span>Bill From</span>
                <strong>${escapeHtml(textValue("companyName", "Your Company"))}</strong>
                <p>${escapeHtml(textValue("companyAddress", "Company address"))}</p>
            </div>
            <div>
                <span>Bill To</span>
                <strong>${escapeHtml(textValue("customerName", "Customer Name"))}</strong>
                <p>${escapeHtml(textValue("customerAddress", "Customer address"))}</p>
            </div>
        </div>
        <table class="invoice-items">
            <thead>
                <tr>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="invoice-bottom">
            <div class="invoice-summary">
                <div class="summary-row">
                    <span>Subtotal</span>
                    <strong>${money(totals.subtotal)}</strong>
                </div>
                <div class="summary-row">
                    <span>Tax (${totals.taxRate}%)</span>
                    <strong>${money(totals.tax)}</strong>
                </div>
                <div class="summary-row">
                    <span>Discount</span>
                    <strong>${money(totals.discount)}</strong>
                </div>
                <div class="summary-row grand">
                    <span>Final Amount</span>
                    <strong>${money(totals.grandTotal)}</strong>
                </div>
            </div>
        </div>
    `;
}

function updateInvoice() {
    updateLineTotals();
    const totals = calculateTotals();
    const markup = buildPreviewMarkup();
    invoicePreview.innerHTML = markup;
    modalInvoicePreview.innerHTML = markup;
    floatingGrandTotal.textContent = money(totals.grandTotal);
    draftStatus.textContent = "Live preview";
}

function validateInvoice() {
    let isValid = true;
    const requiredFields = document.querySelectorAll(".required-field");

    requiredFields.forEach((field) => {
        const value = field.value.trim();
        const numericInvalid = field.type === "number" && Number(field.value) < 0;
        const emptyInvalid = !value;
        const emailInvalid = field.type === "email" && value && !field.checkValidity();
        const invalid = emptyInvalid || numericInvalid || emailInvalid;
        field.classList.toggle("field-error", invalid);
        if (invalid) {
            isValid = false;
        }
    });

    if (!getItems().length) {
        isValid = false;
    }

    return isValid;
}

function clearForm() {
    form.reset();
    tableBody.innerHTML = "";
    document.getElementById("invoiceDate").value = new Date().toISOString().slice(0, 10);
    document.getElementById("invoiceNumber").value = `INV-${new Date().getFullYear()}-001`;
    taxRateInput.value = 18;
    discountInput.value = 0;
    createRow();
    updateInvoice();
    showToast("Invoice form cleared", "danger");
}

function printableStyles() {
    return `
        @page { size: A4; margin: 14mm; }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            color: #1b2336;
            background: #ffffff;
            font-family: Arial, Helvetica, sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        .invoice-preview {
            width: 100%;
            padding: 0;
            color: #1b2336;
            background: #ffffff;
        }
        .invoice-top {
            display: flex;
            justify-content: space-between;
            gap: 24px;
            padding-bottom: 22px;
            border-bottom: 2px solid #edf0f6;
        }
        .brand-mark {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 52px;
            height: 52px;
            margin-bottom: 14px;
            border-radius: 16px;
            color: #ffffff;
            background: linear-gradient(135deg, #3867ff, #0f9f72);
            font-weight: 900;
        }
        h3 {
            margin: 0;
            font-size: 26px;
            font-weight: 900;
        }
        p {
            margin: 4px 0;
            color: #667085;
        }
        .invoice-meta {
            min-width: 180px;
            text-align: right;
        }
        .invoice-meta h4 {
            margin: 0 0 12px;
            color: #3867ff;
            font-size: 34px;
            font-weight: 900;
        }
        .invoice-parties {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            padding: 22px 0;
        }
        .invoice-parties span,
        .invoice-summary span {
            display: block;
            color: #8a94a6;
            font-size: 11px;
            font-weight: 900;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }
        .invoice-parties strong {
            display: block;
            margin: 6px 0;
            font-size: 16px;
        }
        .invoice-items {
            width: 100%;
            border-collapse: collapse;
            page-break-inside: auto;
        }
        .invoice-items tr {
            page-break-inside: avoid;
            page-break-after: auto;
        }
        .invoice-items th,
        .invoice-items td {
            padding: 12px;
            border-bottom: 1px solid #edf0f6;
            text-align: left;
            vertical-align: top;
        }
        .invoice-items th {
            color: #475467;
            background: #f5f7fb;
            font-size: 12px;
            font-weight: 900;
            text-transform: uppercase;
        }
        .invoice-items td:nth-child(2),
        .invoice-items td:nth-child(3),
        .invoice-items td:nth-child(4),
        .invoice-items th:nth-child(2),
        .invoice-items th:nth-child(3),
        .invoice-items th:nth-child(4) {
            text-align: right;
        }
        .invoice-bottom {
            display: flex;
            justify-content: flex-end;
            padding-top: 22px;
        }
        .invoice-summary {
            width: 320px;
        }
        .summary-row {
            display: flex;
            justify-content: space-between;
            gap: 18px;
            padding: 9px 0;
            border-bottom: 1px solid #edf0f6;
            color: #475467;
        }
        .summary-row.grand {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 18px;
            margin-top: 8px;
            padding: 13px 0 0;
            border-top: 2px solid #182033;
            border-radius: 0;
            color: #182033;
            background: transparent;
            font-size: 17px;
            font-weight: 900;
        }
        .summary-row.grand span {
            color: #182033;
        }
        @media (max-width: 640px) {
            .invoice-top,
            .invoice-parties {
                display: block;
            }
            .invoice-meta {
                margin-top: 18px;
                text-align: left;
            }
        }
    `;
}

function printInvoice(message = "Opening print dialog") {
    if (!validateInvoice()) {
        showToast("Please complete all required fields before printing", "danger");
        return;
    }
    updateInvoice();
    const printWindow = window.open("", "_blank", "width=900,height=1200");
    if (!printWindow) {
        showToast("Please allow popups to print the invoice", "danger");
        return;
    }
    printWindow.document.open();
    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${escapeHtml(textValue("invoiceNumber", "Invoice"))}</title>
            <style>${printableStyles()}</style>
        </head>
        <body>
            <main class="invoice-preview">${buildPreviewMarkup()}</main>
            <script>
                window.addEventListener("load", function () {
                    window.focus();
                    window.print();
                });
            <\/script>
        </body>
        </html>
    `);
    printWindow.document.close();
    showToast(message, "success");
}

addRowBtn.addEventListener("click", () => {
    createRow();
    showToast("Product row added", "primary");
});

tableBody.addEventListener("click", (event) => {
    if (!event.target.classList.contains("remove-row")) {
        return;
    }
    const rows = tableBody.querySelectorAll(".product-row");
    if (rows.length === 1) {
        showToast("At least one product row is required", "warning");
        return;
    }
    event.target.closest("tr").remove();
    updateInvoice();
    showToast("Product row removed", "secondary");
});

document.addEventListener("input", (event) => {
    if (event.target.closest("#invoiceForm")) {
        event.target.classList.remove("field-error");
        updateInvoice();
    }
});

form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateInvoice();
    if (!validateInvoice()) {
        showToast("Please fill all required fields correctly", "danger");
        return;
    }
    showToast("Invoice generated successfully", "success");
});

document.getElementById("printBtn").addEventListener("click", () => printInvoice());
document.getElementById("modalPrintBtn").addEventListener("click", () => printInvoice());
document.getElementById("downloadBtn").addEventListener("click", () => {
    printInvoice("Choose Save as PDF in the print dialog");
});
document.getElementById("confirmClearBtn").addEventListener("click", clearForm);

themeToggle.addEventListener("change", () => {
    const theme = themeToggle.checked ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    showToast(`${theme === "dark" ? "Dark" : "Light"} theme enabled`, "primary");
});

document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.dataset.theme = "light";
    themeToggle.checked = false;
    document.getElementById("invoiceDate").value = new Date().toISOString().slice(0, 10);
    document.getElementById("invoiceNumber").value = `INV-${new Date().getFullYear()}-001`;
    createRow();
    updateInvoice();
});
