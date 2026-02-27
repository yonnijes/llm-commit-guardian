import chalk from 'chalk';
import ora from 'ora';

/**
 * Audit result types
 */
export interface AuditError {
  file: string;
  line: number;
  rule: string;
  message: string;
  suggestion: string;
}

export interface AuditResult {
  status: 'PASS' | 'FAIL';
  errors: AuditError[];
  duration: number;
  provider: string;
  model: string;
}

/**
 * Terminal reporter using chalk for colors
 */
export class Reporter {
  private spinner: ReturnType<typeof ora> | null = null;

  /**
   * Start a loading spinner
   */
  startSpinner(message: string): void {
    this.spinner = ora({
      text: chalk.cyan(message),
      spinner: 'dots',
      color: 'cyan',
    }).start();
  }

  /**
   * Stop the spinner with success message
   */
  stopSpinner(successMessage?: string): void {
    if (this.spinner) {
      this.spinner.succeed(successMessage ? chalk.green(successMessage) : undefined);
      this.spinner = null;
    }
  }

  /**
   * Stop the spinner with failure message
   */
  failSpinner(failureMessage?: string): void {
    if (this.spinner) {
      this.spinner.fail(failureMessage ? chalk.red(failureMessage) : undefined);
      this.spinner = null;
    }
  }

  /**
   * Report audit PASSED
   */
  reportPass(result: AuditResult): void {
    console.log('\n' + chalk.bgGreen.black(' ✓ PASS ') + '\n');
    console.log(chalk.green('┌─────────────────────────────────────────'));
    console.log(chalk.green('│') + chalk.gray('  Code audit passed!'));
    console.log(chalk.green('│'));
    console.log(chalk.green('│') + chalk.gray(`  Provider: ${result.provider}`));
    console.log(chalk.green('│') + chalk.gray(`  Model: ${result.model}`));
    console.log(chalk.green('│') + chalk.gray(`  Duration: ${result.duration.toFixed(2)}s`));
    console.log(chalk.green('└─────────────────────────────────────────') + '\n');
  }

  /**
   * Report audit FAILED with detailed errors
   */
  reportFail(result: AuditResult): void {
    console.log('\n' + chalk.bgRed.white(' ✗ FAIL ') + '\n');
    
    console.log(chalk.red('┌─────────────────────────────────────────'));
    console.log(chalk.red('│') + chalk.gray('  Code audit failed. Please fix the following:'));
    console.log(chalk.red('└─────────────────────────────────────────') + '\n');

    result.errors.forEach((error, index) => {
      const num = index + 1;
      const fileLink = error.file !== 'unknown' ? chalk.bold(` ${error.file}:${error.line}`) : '';
      console.log(chalk.yellow(`[${num}]`) + fileLink);
      console.log(chalk.gray(`    Rule: ${error.rule}`));
      console.log(chalk.red(`    ✖ ${error.message}`));
      console.log(chalk.green(`    → ${error.suggestion}`));
      console.log();
    });

    console.log(chalk.gray(`Provider: ${result.provider} | Model: ${result.model} | Duration: ${result.duration.toFixed(2)}s`));
    console.log();
  }

  /**
   * Report warning (warn-only mode)
   */
  reportWarning(result: AuditResult): void {
    console.log('\n' + chalk.bgYellow.black(' ⚠ WARN ') + '\n');
    
    console.log(chalk.yellow('┌─────────────────────────────────────────'));
    console.log(chalk.yellow('│') + chalk.gray('  Code has issues (warn-only mode, commit allowed)'));
    console.log(chalk.yellow('└─────────────────────────────────────────') + '\n');

    result.errors.forEach((error, index) => {
      const num = index + 1;
      console.log(chalk.gray(`[${num}]`) + chalk.bold(` ${error.file}:${error.line}`));
      console.log(chalk.gray(`    Rule: ${error.rule}`));
      console.log(chalk.yellow(`    ⚠ ${error.message}`));
      console.log(chalk.gray(`    → ${error.suggestion}`));
      console.log();
    });
  }

  /**
   * Report an error (non-audit related)
   */
  reportError(message: string, error?: unknown): void {
    console.log('\n' + chalk.bgRed.white(' ERROR ') + '\n');
    console.log(chalk.red(message));
    if (error) {
      console.log(chalk.gray(String(error)));
    }
    console.log();
  }

  /**
   * Report info message
   */
  reportInfo(message: string): void {
    console.log(chalk.blue('ℹ ') + chalk.gray(message));
  }
}

export const reporter = new Reporter();
