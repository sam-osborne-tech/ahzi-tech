const separators = [',', ';', '\t']

// A saved spreadsheet can use another separator than the original download.
export function separatorOf(line: string) {
  const uses = (separator: string) => line.split(separator).length
  return separators.reduce((most, next) => (uses(next) > uses(most) ? next : most))
}

// Splits a CSV file that arrives in pieces. Quotes, and line ends inside them, can
// fall on the edge between two pieces.
export function createCsvSplitter(separator: string, onRow: (cells: string[]) => void) {
  let cell = ''
  let cells: string[] = []
  let quoted = false
  let quoteEnded = false

  const endCell = () => {
    cells.push(cell)
    cell = ''
  }
  const endRow = () => {
    endCell()
    if (cells.length > 1 || cells[0]) onRow(cells)
    cells = []
  }

  return {
    end: endRow,
    push(text: string) {
      let start = 0
      const take = (at: number) => {
        cell += text.slice(start, at)
        start = at + 1
      }

      for (let at = 0; at < text.length; at += 1) {
        const sign = text[at]
        if (quoted) {
          if (sign !== '"') continue
          take(at)
          quoted = false
          quoteEnded = true
          continue
        }
        if (sign === '"') {
          take(at)
          if (quoteEnded) cell += sign
          quoted = true
        } else if (sign === separator) {
          take(at)
          endCell()
        } else if (sign === '\n' || sign === '\r') {
          take(at)
          endRow()
        }
        quoteEnded = false
      }
      cell += text.slice(start)
    },
  }
}
