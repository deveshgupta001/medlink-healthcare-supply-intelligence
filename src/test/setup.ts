import '@testing-library/jest-dom/vitest';
import {cleanup} from '@testing-library/react';
import {toHaveNoViolations} from 'jest-axe';
import {afterEach, expect} from 'vitest';

expect.extend(toHaveNoViolations);

afterEach(() => {
  cleanup();
});

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Assertion<R, T> {
    toHaveNoViolations(): R;
  }
  interface AsymmetricMatchersContaining {
    toHaveNoViolations(): unknown;
  }
}
