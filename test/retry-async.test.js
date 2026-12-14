const { expect } = require('chai');
const retryAsync = require('../src/js/lib/helpers/retry-async');

function failingFn(failures, result = 'ok') {
  let calls = 0;
  const fn = async () => {
    calls += 1;
    if (calls <= failures) {
      throw new Error(`failure ${calls}`);
    }
    return result;
  };
  fn.calls = () => calls;
  return fn;
}

describe('retryAsync', () => {
  it('resolves on the first attempt without retrying', async () => {
    const fn = failingFn(0);
    const retries = [];
    const result = await retryAsync(fn, { delay: 0, onRetry: (err, n) => retries.push(n) });
    expect(result).to.equal('ok');
    expect(fn.calls()).to.equal(1);
    expect(retries).to.deep.equal([]);
  });

  it('resolves after fewer failures than retries', async () => {
    const fn = failingFn(2);
    const retries = [];
    const result = await retryAsync(fn, {
      retries: 3,
      delay: 0,
      onRetry: (err, n) => retries.push([err.message, n]),
    });
    expect(result).to.equal('ok');
    expect(fn.calls()).to.equal(3);
    expect(retries).to.deep.equal([['failure 1', 1], ['failure 2', 2]]);
  });

  it('rejects with the last error after exhausting the retries', async () => {
    const fn = failingFn(10);
    let error = null;
    try {
      await retryAsync(fn, { retries: 3, delay: 0 });
    } catch (err) {
      error = err;
    }
    expect(error).to.be.an('error');
    expect(error.message).to.equal('failure 4');
    expect(fn.calls()).to.equal(4);
  });

  it('does not retry when retries is 0', async () => {
    const fn = failingFn(1);
    let error = null;
    try {
      await retryAsync(fn, { retries: 0, delay: 0 });
    } catch (err) {
      error = err;
    }
    expect(error.message).to.equal('failure 1');
    expect(fn.calls()).to.equal(1);
  });
});
