import env from "../config/env.js";

async function runCode({ source_code, language_id, stdin }) {
  const headers = {
    "Content-Type": "application/json"
  };

  if (env.judge0ApiKey) {
    headers["X-Auth-Token"] = env.judge0ApiKey;
  }

  const response = await fetch(`${env.judge0Url}/submissions?base64_encoded=false&wait=true`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      source_code,
      language_id,
      stdin
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Judge0 request failed with ${response.status}: ${errorText}`);
  }

  const data = await response.json();

  return {
    status: data.status,
    stdout: data.stdout,
    time: data.time,
    memory: data.memory,
    stderr: data.stderr,
    compile_output: data.compile_output,
    message: data.message
  };
}

export { runCode };
