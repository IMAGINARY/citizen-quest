/**
 * Calls an async function, retrying it with exponential backoff if it rejects.
 *
 * @param {Function} fn
 *  Function that returns a promise. It's called once per attempt.
 * @param {Object} [options]
 * @param {number} [options.retries=3]
 *  Number of retries after the first attempt.
 * @param {number} [options.delay=500]
 *  Delay (in ms) before the first retry.
 * @param {number} [options.backoff=2]
 *  Multiplier applied to the delay after each retry.
 * @param {Function} [options.onRetry]
 *  Called as onRetry(err, retryNumber) before waiting for each retry.
 * @returns {Promise<*>}
 *  Resolves with the result of the first successful attempt, or rejects with the
 *  error of the last attempt.
 */
async function retryAsync(fn, options = {}) {
  const {
    retries = 3,
    delay = 500,
    backoff = 2,
    onRetry = null,
  } = options;

  let attempt = 0;
  for (;;) {
    try {
      // eslint-disable-next-line no-await-in-loop
      return await fn();
    } catch (err) {
      if (attempt >= retries) {
        throw err;
      }
      attempt += 1;
      if (onRetry) {
        onRetry(err, attempt);
      }
      const wait = delay * (backoff ** (attempt - 1));
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => { setTimeout(resolve, wait); });
    }
  }
}

module.exports = retryAsync;
