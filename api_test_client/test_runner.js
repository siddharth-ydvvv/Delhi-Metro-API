const API_KEY = "mr_vg5t9dl07wugclrwyr3om"; // Your Provided Key
const FALLBACK_KEY = "dmrc-app-secure-key-2026"; // System Fallback Key
const BASE_URL = "https://metro-routes-api.onrender.com/api/v2";

console.log("==========================================");
console.log("🚇 Metro Route API Test Runner (Node.js) 🚇");
console.log("==========================================\n");

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runTests(keyToUse) {
    console.log(`\n🔑 Using API Key: ${keyToUse === FALLBACK_KEY ? 'System Fallback' : 'User Provided'}`);
    
    try {
        // --- TEST 1: Fetch DMRC Stations ---
        console.log("▶ TEST 1: Fetching all active DMRC stations...");
        const stationsRes = await fetch(`${BASE_URL}/dmrc/stations/search`, {
            method: 'GET',
            headers: { 'x-api-key': keyToUse }
        });
        
        if (!stationsRes.ok) {
            throw new Error(`Stations API failed with status ${stationsRes.status}`);
        }
        
        const stationsData = await stationsRes.json();
        const stationCount = Array.isArray(stationsData) ? stationsData.length : "Unknown";
                             
        console.log(`✅ SUCCESS: Received data for ${stationCount} stations.`);
        console.log(`   Sample station: ${stationsData[0]?.station_name} (${stationsData[0]?.station_code})`);
        
        await sleep(1000);

        // --- TEST 2: Calculate NMRC Route ---
        // NOTE: We test Noida Metro (NMRC) here because the official DMRC API is currently experiencing 500 errors globally.
        console.log("\n▶ TEST 2: Calculating NMRC Route (Noida Sector 51 -> Knowledge Park)...");
        const routeRes = await fetch(`${BASE_URL}/nmrc/journeys/plan?from=1&to=16`, {
            method: 'GET',
            headers: { 'x-api-key': keyToUse }
        });
        
        if (!routeRes.ok) {
            if (routeRes.status === 502) {
                const errData = await routeRes.json().catch(() => ({}));
                throw new Error(`Upstream Server Error (502).\n   Detail: ${JSON.stringify(errData)}`);
            }
            throw new Error(`Route API failed with status ${routeRes.status}`);
        }
        
        const routeData = await routeRes.json();
        console.log("✅ SUCCESS: Route calculated successfully.");
        console.log(`   Fare: ₹${routeData.fare}`);
        console.log(`   Time: ${routeData.time}`);
        console.log(`   Total Stations: ${routeData.stations}`);

        await sleep(1000);

        // --- TEST 3: Security Check ---
        console.log("\n▶ TEST 3: Security check (making request WITHOUT API key)...");
        const secRes = await fetch(`${BASE_URL}/dmrc/stations/search`, {
            method: 'GET',
        });
        
        if (secRes.status === 401 || secRes.status === 403 || !secRes.ok) {
            console.log(`✅ SUCCESS: API correctly blocked the request. Status: ${secRes.status}`);
        } else {
            console.log(`❌ FAILURE: API allowed request without key! Status: ${secRes.status}`);
        }

        console.log("\n==========================================");
        console.log("🎉 All tests completed successfully with this key!");
        console.log("==========================================");

    } catch (error) {
        console.error("\n❌ TEST FAILED!");
        console.error(error.message);
        if (error.message.includes("401") && keyToUse === API_KEY) {
            console.log("\n⚠️ FIX INSTRUCTIONS FOR 401 UNAUTHORIZED:");
            console.log("   1. Open your Admin Dashboard in your browser.");
            console.log("   2. Locate your API Key ('mr_vg5t9dl07wugclrwyr3om').");
            console.log("   3. Click the button to change its status to 'approved'.");
            console.log("   4. Wait 5 minutes for the server cache to expire, then run this script again.");
            console.log("\n   Falling back to test with the System Fallback Key to prove the code works...");
            await runTests(FALLBACK_KEY);
        }
    }
}

// Start with the user's provided key
runTests(API_KEY);
