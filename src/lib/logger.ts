import chalk from 'chalk';
import ora, { Ora } from 'ora';

export class Logger {
  private spinner: Ora | null = null;

  info(message: string): void {
    console.log(chalk.blue('ℹ'), message);
  }

  success(message: string): void {
    console.log(chalk.green('✓'), message);
  }

  error(message: string): void {
    console.error(chalk.red('✗'), message);
  }

  warn(message: string): void {
    console.warn(chalk.yellow('⚠'), message);
  }

  startSpinner(message: string): void {
    this.spinner = ora(message).start();
  }

  updateSpinner(message: string): void {
    if (this.spinner) {
      this.spinner.text = message;
    }
  }

  succeedSpinner(message?: string): void {
    if (this.spinner) {
      this.spinner.succeed(message);
      this.spinner = null;
    }
  }

  failSpinner(message?: string): void {
    if (this.spinner) {
      this.spinner.fail(message);
      this.spinner = null;
    }
  }

  table(data: Array<Record<string, string | number>>): void {
    if (data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const colWidths = headers.map(h => 
      Math.max(h.length, ...data.map(row => String(row[h] || '').length))
    );
    
    // Header
    console.log('\n' + headers.map((h, i) => h.padEnd(colWidths[i])).join('  '));
    console.log(headers.map((_, i) => '─'.repeat(colWidths[i])).join('  '));
    
    // Rows
    data.forEach(row => {
      console.log(headers.map((h, i) => String(row[h] || '').padEnd(colWidths[i])).join('  '));
    });
    console.log();
  }
}

export const logger = new Logger();
