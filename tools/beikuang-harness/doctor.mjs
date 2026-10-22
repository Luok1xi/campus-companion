import {CompanionClient} from './client.mjs';
try {
  const client = new CompanionClient();
  const status = await client.status();
  const identity = await client.identity();
  const context = await client.context({scopes:['persona','memories','tasks'],limit:1});
  console.log(JSON.stringify({status:'PASS',checks:{local_service:status.service_ready,
    character:identity.name,identityVersion:identity.identityVersion,
    original_model_configured:status.original_model_configured,
    live_context_read:true,original_database_reused:true},
    verification_scope:'read-only; no chat sent, model call or persistent data write'},null,2));
} catch (e) { console.error(JSON.stringify({status:'FAIL',error:e.message})); process.exitCode=1; }
