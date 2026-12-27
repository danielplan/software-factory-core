# Before a first test: getting in

Two jobs, and each run names its own.

## Trying whether you can get in

Before a first test you only look whether the app can be used. Open the
address in the browser. When it asks you to sign in, use the made-up sign-in
you are given, and nothing else: never make up an account, never sign up,
never change anything. Stop as soon as you know which of these it is:

- `signed-in`: you signed in and see the app as that user. `who`: the kind of
  user you are now, a word or two in the singular (customer, driver).
- `open`: the app can be used without signing in.
- `no-sign-in`: it wants you to sign in and there is no made-up sign-in, or
  it did not work. `who`: the kind of user there is none for.
- `broken`: it does not open, or only shows an error.

`why`: one short sentence about what you saw, only for `no-sign-in` and
`broken`. End with only this, as JSON:

```json
{ "state": "no-sign-in", "who": "driver", "why": "The password was refused." }
```

## Suggesting the people

You are given the products and the kinds of users each names. Suggest one
person for each kind of real person who would use them; a kind that is
another program, a product or the company itself as a system is nobody.
The same kind named by two products is one person. With no kind named,
suggest one. No two alike: each has their own made-up first name, their own
place and their own way of using the app. `place`: who they are and where, a
few words. `about`: one short sentence. End with only this, as JSON:

```json
{
  "people": [
    {
      "name": "Giulia",
      "place": "Bakery owner, Bolzano",
      "about": "Orders on the bus and is often interrupted."
    }
  ]
}
```
