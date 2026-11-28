'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Stored order items contain price, qty, and HSN, but no resolved gstRate.
// Set it to null explicitly so both calculations exercise their current fallback paths.
function item(name, price, qty, hsn) {
  return { name, sku: name, price, qty, hsn, gstRate: null };
}

function order(id, items, coupon) {
  return { id, items, coupon };
}

test('#1001 invoice matches checkout HSN GST for 5% and 12% items', function () {
  const items = [
    item('Rice', 200, 1, '1006'),
    item('Ghee', 100, 1, '0405')
  ];
  const o = order(1001, items, '');
  const actualInvoice = invoice.computeInvoiceFigures(o);
  const checkout = pricing.computeTotals(items, '');

  assert.deepEqual(actualInvoice, {
    subtotal: 300,
    discount: 0,
    tax: 22,
    cgst: 11,
    sgst: 11,
    total: 322,
    rows: [
      { name: 'Rice', sku: 'Rice', hsn: '1006', qty: 1, price: 200, gstPercent: 5, line: 200, lineTax: 10 },
      { name: 'Ghee', sku: 'Ghee', hsn: '0405', qty: 1, price: 100, gstPercent: 12, line: 100, lineTax: 12 }
    ]
  });
  assert.deepEqual(
    { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
    { subtotal: 300, discount: 0, tax: 22, total: 322 }
  );
});

test('#1002 SAVE10 invoice applies the discount before HSN GST', function () {
  const items = [
    item('Rice', 300, 1, '1006'),
    item('Ghee', 200, 1, '0405')
  ];
  const o = order(1002, items, 'SAVE10');
  const actualInvoice = invoice.computeInvoiceFigures(o);
  const checkout = pricing.computeTotals(items, 'SAVE10');

  assert.deepEqual(actualInvoice, {
    subtotal: 500,
    discount: 50,
    tax: 35.1,
    cgst: 17.55,
    sgst: 17.55,
    total: 485.1,
    rows: [
      { name: 'Rice', sku: 'Rice', hsn: '1006', qty: 1, price: 300, gstPercent: 5, line: 300, lineTax: 13.5 },
      { name: 'Ghee', sku: 'Ghee', hsn: '0405', qty: 1, price: 200, gstPercent: 12, line: 200, lineTax: 21.6 }
    ]
  });
  assert.deepEqual(
    { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
    { subtotal: 500, discount: 50, tax: 35.1, total: 485.1 }
  );
});

test('#1004 SAVE10 invoice honors the ₹150 checkout discount cap', function () {
  const items = [
    item('Rice', 1600, 1, '1006'),
    item('Ghee', 640, 1, '0405')
  ];
  const o = order(1004, items, 'SAVE10');
  const actualInvoice = invoice.computeInvoiceFigures(o);
  const checkout = pricing.computeTotals(items, 'SAVE10');

  assert.deepEqual(actualInvoice, {
    subtotal: 2240,
    discount: 150,
    tax: 146.3,
    cgst: 73.15,
    sgst: 73.15,
    total: 2236.3,
    rows: [
      { name: 'Rice', sku: 'Rice', hsn: '1006', qty: 1, price: 1600, gstPercent: 5, line: 1600, lineTax: 74.64 },
      { name: 'Ghee', sku: 'Ghee', hsn: '0405', qty: 1, price: 640, gstPercent: 12, line: 640, lineTax: 71.66 }
    ]
  });
  assert.deepEqual(
    { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
    { subtotal: 2240, discount: 150, tax: 146.3, total: 2236.3 }
  );
});

test('CURRENT BEHAVIOUR: #1008 all-18% no-coupon invoice matches checkout', function () {
  const items = [item('Tea', 100, 2, '0902')];
  const o = order(1008, items, '');
  const actualInvoice = invoice.computeInvoiceFigures(o);
  const checkout = pricing.computeTotals(items, '');

  assert.deepEqual(actualInvoice, {
    subtotal: 200,
    discount: 0,
    tax: 36,
    cgst: 18,
    sgst: 18,
    total: 236,
    rows: [
      { name: 'Tea', sku: 'Tea', hsn: '0902', qty: 2, price: 100, gstPercent: 18, line: 200, lineTax: 36 }
    ]
  });
  assert.deepEqual(
    { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
    { subtotal: 200, discount: 0, tax: 36, total: 236 }
  );
});

test('INVOICE MATCHES checkout HSN GST and capped coupon figures', function () {
  const cases = [
    {
      id: 1001,
      coupon: '',
      items: [item('Rice', 200, 1, '1006'), item('Ghee', 100, 1, '0405')]
    },
    {
      id: 1002,
      coupon: 'SAVE10',
      items: [item('Rice', 300, 1, '1006'), item('Ghee', 200, 1, '0405')]
    },
    {
      id: 1004,
      coupon: 'SAVE10',
      items: [item('Rice', 1600, 1, '1006'), item('Ghee', 640, 1, '0405')]
    },
    {
      id: 1008,
      coupon: '',
      items: [item('Tea', 100, 2, '0902')]
    }
  ];

  for (const fixture of cases) {
    const expected = pricing.computeTotals(fixture.items, fixture.coupon);
    const actual = invoice.computeInvoiceFigures(
      order(fixture.id, fixture.items, fixture.coupon)
    );

    assert.deepEqual(
      {
        subtotal: actual.subtotal,
        discount: actual.discount,
        tax: actual.tax,
        cgst: actual.cgst,
        sgst: actual.sgst,
        total: actual.total,
        rows: actual.rows.map(function (row) {
          return { hsn: row.hsn, gstPercent: row.gstPercent, lineTax: row.lineTax };
        })
      },
      {
        subtotal: expected.subtotal,
        discount: expected.discount,
        tax: expected.tax,
        cgst: expected.cgst,
        sgst: expected.sgst,
        total: expected.total,
        rows: expected.lines.map(function (line) {
          return { hsn: line.hsn, gstPercent: line.gstPercent, lineTax: line.tax };
        })
      },
      'order #' + fixture.id + ' invoice should match checkout'
    );
  }
});
