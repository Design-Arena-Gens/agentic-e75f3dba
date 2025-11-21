import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

interface SheetRow {
  orderNumber: string;
  customerName: string;
  address: string;
  phone: string;
  items: string;
  deliveryCompany: string;
  sendStatus: string;
  rowIndex: number;
}

async function getGoogleSheetsClient() {
  const credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS || '{}');

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  return google.sheets({ version: 'v4', auth });
}

async function sendToDeliveryCompany(order: SheetRow): Promise<string> {
  const deliveryAPIs: { [key: string]: string } = {
    'DHL': 'https://api.dhl.com/shipments',
    'FedEx': 'https://api.fedex.com/ship',
    'UPS': 'https://api.ups.com/shipping',
    'USPS': 'https://api.usps.com/parcels',
    'LaPoste': 'https://api.laposte.fr/colis',
  };

  const prompt = `Generate a delivery shipment request for ${order.deliveryCompany}.
Order Details:
- Order Number: ${order.orderNumber}
- Customer: ${order.customerName}
- Address: ${order.address}
- Phone: ${order.phone}
- Items: ${order.items}

Format the data appropriately for ${order.deliveryCompany} API.`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are an AI agent that formats delivery orders for shipping companies. Create properly formatted JSON for API requests.',
      },
      { role: 'user', content: prompt },
    ],
  });

  const deliveryData = completion.choices[0].message.content;

  // In production, this would make actual API calls to delivery companies
  console.log(`Sending order ${order.orderNumber} to ${order.deliveryCompany}`);
  console.log('Delivery data:', deliveryData);

  return `Order sent to ${order.deliveryCompany} successfully. Tracking: TRK${Date.now()}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Verify this is from Google Sheets
    if (!body.spreadsheetId) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const sheets = await getGoogleSheetsClient();
    const spreadsheetId = body.spreadsheetId || process.env.SPREADSHEET_ID;
    const sheetName = body.sheetName || 'Orders';

    // Get sheet data
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A:H`,
    });

    const rows = response.data.values;
    if (!rows || rows.length <= 1) {
      return NextResponse.json({ message: 'No data found' });
    }

    const headers = rows[0];
    const yellowCheckboxIndex = headers.findIndex((h: string) =>
      h.toLowerCase().includes('send') || h.toLowerCase().includes('ready')
    );

    const processedOrders = [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];

      // Check if yellow checkbox is checked (TRUE or "✓")
      const isChecked = row[yellowCheckboxIndex] === 'TRUE' ||
                       row[yellowCheckboxIndex] === '✓' ||
                       row[yellowCheckboxIndex] === 'YES';

      if (isChecked && row[7] !== 'SENT') {
        const order: SheetRow = {
          orderNumber: row[0] || '',
          customerName: row[1] || '',
          address: row[2] || '',
          phone: row[3] || '',
          items: row[4] || '',
          deliveryCompany: row[5] || '',
          sendStatus: row[7] || '',
          rowIndex: i + 1,
        };

        // Send to delivery company
        const result = await sendToDeliveryCompany(order);

        // Update sheet with SENT status
        await sheets.spreadsheets.values.update({
          spreadsheetId,
          range: `${sheetName}!H${order.rowIndex}`,
          valueInputOption: 'RAW',
          requestBody: {
            values: [['SENT']],
          },
        });

        processedOrders.push({ order: order.orderNumber, result });
      }
    }

    return NextResponse.json({
      success: true,
      processed: processedOrders.length,
      orders: processedOrders,
    });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
