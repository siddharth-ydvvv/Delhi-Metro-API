# 🚀 Metro Route SDK Publishing Guide

This guide provides step-by-step instructions for publishing the Python and JavaScript SDKs to the global package registries (PyPI and NPM) so that anyone in the world can install them.

## 🐍 Publishing the Python SDK (PyPI)

The Python SDK needs to be published to the Python Package Index (PyPI).

### Step 1: Create a PyPI Account
1. Go to [https://pypi.org/account/register/](https://pypi.org/account/register/).
2. Fill out your details:
   - **Name:** Siddharth
   - **Email:** app.details@zohomail.in
   - **Username:** `siddharth7307` (or any unique username you prefer)
   - **Password:** Choose a secure password.
3. Verify your email address by clicking the link sent to your inbox.

### Step 2: Install Build Tools
Open your terminal in the `Delhi Metro API` folder and run:
```powershell
pip install --upgrade build twine
```

### Step 3: Build the Package
Navigate to the Python SDK folder and build the distribution files:
```powershell
cd "d:\Codes\Delhi Metro API\sdks\python-sdk"
python -m build
```
*This will create a `dist/` folder containing a `.tar.gz` and a `.whl` file.*

### Step 4: Upload to PyPI
Use `twine` to securely upload your newly built package:
```powershell
python -m twine upload dist/*
```
- It will prompt you for your PyPI **username** and **password**.
- *Note: For enhanced security, PyPI recommends generating an API Token from your account settings. If you use a token, your username is exactly `__token__` and the password is the long token string starting with `pypi-`.*

Once successful, your package is live! Anyone can run `pip install metro-route-sdk`.

---

## 🟨 Publishing the JavaScript SDK (NPM)

The JavaScript SDK needs to be published to the Node Package Manager (NPM).

### Step 1: Create an NPM Account
1. Go to [https://www.npmjs.com/signup](https://www.npmjs.com/signup).
2. Fill out your details:
   - **Username:** `siddharth7307` (or similar)
   - **Email:** app.details@zohomail.in
   - **Password:** Choose a secure password.
3. Check your email for an OTP (One-Time Password) to verify your account.

### Step 2: Log In to NPM via Terminal
Open your terminal and authenticate your NPM account on your local machine:
```powershell
npm login
```
- You will be prompted to enter your NPM **username**, **password**, and **email**.
- You may also be sent an OTP to your email that you must type into the terminal.

### Step 3: Publish the Package
Navigate to the JS SDK folder and execute the publish command:
```powershell
cd "d:\Codes\Delhi Metro API\sdks\js-sdk"
npm publish
```

Once successful, your package is live! Anyone can run `npm install metro-route-sdk`.

---

## 🔄 How to Release a New Update in the Future

Whenever you fix a bug or add a new feature to the SDKs, you cannot publish over the existing version. You must "bump" the version number.

**For Python:**
1. Open `sdks/python-sdk/pyproject.toml`
2. Change `version = "0.1.0"` to `version = "0.1.1"` (or `0.2.0`)
3. Run `python -m build` and `python -m twine upload dist/*`

**For JavaScript:**
1. Open `sdks/js-sdk/package.json`
2. Change `"version": "0.1.0"` to `"version": "0.1.1"`
3. Run `npm publish`
