export function parseSqlDump(sqlContent: string): Record<string, any[]> {
  const tablesData: Record<string, any[]> = {};
  
  // Clean single line comments
  const lines = sqlContent.split('\n');
  const cleanedLines: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('--')) {
      cleanedLines.push(line);
    }
  }
  const cleanSql = cleanedLines.join('\n');

  // Match INSERT INTO Statements
  const insertRegex = /INSERT\s+INTO\s+\[?(\w+)\]?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]+?);/gi;
  let match: RegExpExecArray | null;

  while ((match = insertRegex.exec(cleanSql)) !== null) {
    const rawTableName = match[1];
    let tableName = rawTableName;
    const lowerTable = rawTableName.toLowerCase();
    if (lowerTable === 'users') tableName = 'yurt_users';
    else if (lowerTable === 'students') tableName = 'yurt_students';
    else if (lowerTable === 'rooms') tableName = 'yurt_rooms';
    else if (lowerTable === 'payments') tableName = 'yurt_payments';
    else if (lowerTable === 'expenses') tableName = 'yurt_expenses';
    else if (lowerTable === 'issues') tableName = 'yurt_issues';
    else if (lowerTable === 'mealmenu') tableName = 'yurt_menu';
    else if (lowerTable === 'meallogs') tableName = 'yurt_meal_logs';
    else if (lowerTable === 'studentlogs') tableName = 'yurt_logs';

    const cols = match[2].split(',').map(c => c.trim().replace(/^\[|\]$/g, '').replace(/^"|"$/g, ''));
    const valuesBlock = match[3];

    if (!tablesData[tableName]) {
      tablesData[tableName] = [];
    }

    // Match each (...) tuple in VALUES
    const tupleRegex = /\(([^()]+(?:\([^()]*\)[^()]*)*)\)/g;
    let tupleMatch: RegExpExecArray | null;

    while ((tupleMatch = tupleRegex.exec(valuesBlock)) !== null) {
      const tupleContent = tupleMatch[1];
      const tokens: string[] = [];
      let cur = '';
      let inString = false;

      for (let i = 0; i < tupleContent.length; i++) {
        const char = tupleContent[i];
        if (char === "'" && (i === 0 || tupleContent[i - 1] !== '\\')) {
          inString = !inString;
        }
        if (char === ',' && !inString) {
          tokens.push(cur.trim());
          cur = '';
        } else {
          cur += char;
        }
      }
      tokens.push(cur.trim());

      const row: Record<string, any> = {};
      cols.forEach((col, idx) => {
        let val = tokens[idx];
        if (val === undefined) return;
        val = val.trim();
        if (val.toUpperCase() === 'NULL') {
          row[col] = null;
        } else if (val.startsWith("N'") && val.endsWith("'")) {
          row[col] = val.slice(2, -1).replace(/''/g, "'");
        } else if (val.startsWith("'") && val.endsWith("'")) {
          row[col] = val.slice(1, -1).replace(/''/g, "'");
        } else if (!isNaN(Number(val))) {
          row[col] = Number(val);
        } else if (val.toLowerCase() === 'true' || val === '1') {
          row[col] = true;
        } else if (val.toLowerCase() === 'false' || val === '0') {
          row[col] = false;
        } else {
          row[col] = val;
        }
      });

      tablesData[tableName].push(row);
    }
  }

  return tablesData;
}
