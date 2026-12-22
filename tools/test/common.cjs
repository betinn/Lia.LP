// Shared setup for the browser checks. Chrome path: set CHROME, or the default Windows install is used.
const path = require('path');
const puppeteer = require('puppeteer-core');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const page = (file) => 'file:///' + path.resolve(__dirname, '../../docs', file || 'index.html').replace(/\\/g, '/');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const launch = () => puppeteer.launch({ executablePath: CHROME, headless: true });
module.exports = { page, wait, launch };
