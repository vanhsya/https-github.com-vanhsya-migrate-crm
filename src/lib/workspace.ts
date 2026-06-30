// Utility functions for direct Google Workspace API integrations from React using OAuth Access Token

export async function createCalendarEvent(
  accessToken: string,
  email: string,
  summary: string,
  description: string,
  dateStr: string // YYYY-MM-DD
) {
  const startDateTime = `${dateStr}T10:00:00Z`;
  const endDateTime = `${dateStr}T11:00:00Z`;

  const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary,
      description,
      start: { dateTime: startDateTime, timeZone: 'UTC' },
      end: { dateTime: endDateTime, timeZone: 'UTC' },
      attendees: [{ email }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to create calendar event: ${await response.text()}`);
  }
  return response.json();
}

export async function createGoogleTask(
  accessToken: string,
  title: string,
  notes: string,
  dueStr: string // YYYY-MM-DD
) {
  const dueDateTime = `${dueStr}T23:59:59.000Z`;

  const response = await fetch('https://www.googleapis.com/tasks/v1/lists/@default/tasks', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title,
      notes,
      due: dueDateTime,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to create Google task: ${await response.text()}`);
  }
  return response.json();
}

export async function sendGmailEmail(
  accessToken: string,
  to: string,
  subject: string,
  bodyHtml: string
) {
  const emailContent = [
    `To: ${to}`,
    'Content-Type: text/html; charset=utf-8',
    'MIME-Version: 1.0',
    `Subject: ${subject}`,
    '',
    bodyHtml
  ].join('\r\n');

  // Base64url encoding
  const base64Safe = btoa(unescape(encodeURIComponent(emailContent)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      raw: base64Safe,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to send email: ${await response.text()}`);
  }
  return response.json();
}

export async function createSpreadsheet(
  accessToken: string,
  title: string,
  headers: string[],
  rows: string[][]
) {
  // 1. Create spreadsheet
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Failed to create spreadsheet: ${await createRes.text()}`);
  }
  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId;

  // 2. Add data
  const values = [headers, ...rows];
  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values,
      }),
    }
  );

  if (!updateRes.ok) {
    throw new Error(`Failed to write values to spreadsheet: ${await updateRes.text()}`);
  }

  return { spreadsheetId, spreadsheetUrl: sheetData.spreadsheetUrl };
}

export async function createGoogleDoc(
  accessToken: string,
  title: string,
  content: string
) {
  // 1. Create doc
  const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });

  if (!createRes.ok) {
    throw new Error(`Failed to create doc: ${await createRes.text()}`);
  }
  const docData = await createRes.json();
  const documentId = docData.documentId;

  // 2. Insert content
  const updateRes = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      requests: [
        {
          insertText: {
            text: content,
            location: { index: 1 },
          },
        },
      ],
    }),
  });

  if (!updateRes.ok) {
    throw new Error(`Failed to populate doc content: ${await updateRes.text()}`);
  }

  return { documentId, docUrl: `https://docs.google.com/document/d/${documentId}/edit` };
}

export async function uploadFileToDrive(
  accessToken: string,
  fileName: string,
  fileContent: string,
  mimeType = 'text/plain'
) {
  const boundary = 'foo_bar_baz_boundary';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadata = {
    name: fileName,
    mimeType: mimeType,
  };

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType}\r\n\r\n` +
    fileContent +
    closeDelimiter;

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to upload file to Drive: ${await response.text()}`);
  }
  const driveFile = await response.json();
  return { fileId: driveFile.id, driveUrl: `https://drive.google.com/file/d/${driveFile.id}/view` };
}
