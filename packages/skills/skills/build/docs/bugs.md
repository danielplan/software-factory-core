# Bugs

- See it fail yourself before you change anything.
- Find where it first goes wrong, and correct it there. Not where it shows.
- A retry, a longer wait, a swallowed error or a special case usually hides the cause.
- Without your fix, your test should fail. Any part you can take out without a test failing probably isn't needed.
- Came back? Find out why the last fix didn't hold.
- Never repair people's stored data yourself. Correct the code, and say which data is affected.
