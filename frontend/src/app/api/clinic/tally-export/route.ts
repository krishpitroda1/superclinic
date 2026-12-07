import { NextRequest, NextResponse } from 'next/server';

interface AccountingRow {
  date: string;
  voucherType: string;
  ledgerName: string;
  partyName: string;
  amountInr: number;
  mode: string;
  status: string;
  narration: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      format = 'csv',
      tenantName = 'SuperClinic Hospital',
      branchName = 'Ahmedabad Main Branch',
      records = []
    }: {
      format?: 'csv' | 'xml';
      tenantName?: string;
      branchName?: string;
      records?: AccountingRow[];
    } = body;

    if (format === 'xml') {
      const vouchersXml = records
        .map(
          (r) => `
    <TALLYMESSAGE xmlns:UDF="TallyUDF">
      <VOUCHER VCHTYPE="${escapeXml(r.voucherType)}" ACTION="Create">
        <DATE>${escapeXml(r.date.replace(/-/g, ''))}</DATE>
        <VOUCHERTYPENAME>${escapeXml(r.voucherType)}</VOUCHERTYPENAME>
        <PARTYLEDGERNAME>${escapeXml(r.partyName)}</PARTYLEDGERNAME>
        <NARRATION>${escapeXml(`${branchName} | ${r.narration} | Mode: ${r.mode} | Status: ${r.status}`)}</NARRATION>
        <ALLLEDGERENTRIES.LIST>
          <LEDGERNAME>${escapeXml(r.ledgerName)}</LEDGERNAME>
          <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
          <AMOUNT>${Number(r.amountInr || 0).toFixed(2)}</AMOUNT>
        </ALLLEDGERENTRIES.LIST>
      </VOUCHER>
    </TALLYMESSAGE>`
        )
        .join('\n');

      const xmlPayload = `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${escapeXml(tenantName)}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>${vouchersXml}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;

      return new NextResponse(xmlPayload, {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Content-Disposition': `attachment; filename="tally-erp-vouchers-${Date.now()}.xml"`
        }
      });
    }

    const csvHeader = 'Date,Branch,Voucher Type,Ledger Account,Party Name,Amount (INR),Payment Mode,Status,Narration';
    const csvRows = records.map((r) =>
      [
        r.date,
        `"${branchName.replace(/"/g, '""')}"`,
        `"${r.voucherType.replace(/"/g, '""')}"`,
        `"${r.ledgerName.replace(/"/g, '""')}"`,
        `"${r.partyName.replace(/"/g, '""')}"`,
        Number(r.amountInr || 0).toFixed(2),
        `"${r.mode.replace(/"/g, '""')}"`,
        `"${r.status.replace(/"/g, '""')}"`,
        `"${r.narration.replace(/"/g, '""')}"`
      ].join(',')
    );

    const csvContent = [csvHeader, ...csvRows].join('\n');
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="superclinic-tally-ledger-${Date.now()}.csv"`
      }
    });
  } catch (err) {
    console.error('Tally export error:', err);
    return NextResponse.json({ error: 'Failed to generate Tally export' }, { status: 500 });
  }
}
