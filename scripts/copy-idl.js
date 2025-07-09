// simple-copy-idl.js - Minimal version
const fs = require("fs");
const path = require("path");

// Configuration
const PROGRAM_NAME = "chess";
const SDK_DIR = "./packages/sdk/src/idl";

// Source files
const idlJson = `./packages/program/target/idl/${PROGRAM_NAME}.json`;
const idlTypes = `./packages/program/target/types/${PROGRAM_NAME}.ts`;

// Destination files
const destJson = path.join(SDK_DIR, `${PROGRAM_NAME}.json`);
const destTypes = path.join(SDK_DIR, `${PROGRAM_NAME}.ts`);

// Create destination directory
fs.mkdirSync(SDK_DIR, { recursive: true });

try {
  // Copy JSON IDL
  if (fs.existsSync(idlJson)) {
    fs.copyFileSync(idlJson, destJson);
    console.log("✅ Copied IDL JSON");
  } else {
    console.log("❌ IDL JSON not found");
  }

  // Copy TypeScript types
  if (fs.existsSync(idlTypes)) {
    fs.copyFileSync(idlTypes, destTypes);
    console.log("✅ Copied IDL Types");
  } else {
    console.log("❌ IDL Types not found");
  }

  console.log("🎉 IDL files copied successfully!");
} catch (error) {
  console.error("❌ Error:", error.message);
}
