// SkyVox: one "thinking effort" choice for Chinese OpenAI-compatible
// endpoints, spoken in whatever each vendor understands.
//
// Zhipu's GLM-5.3 / 5.4 family always thinks and takes `reasoning_effort`
// low | high | max; leaving it out means `max`, the slowest. Older Zhipu
// models, DeepSeek and Qwen can turn thinking off completely.
//
// Endpoints we haven't checked get nothing added, so a guess can never turn
// a working request into a 400.
const { vendorForBaseUrl } = require("./cn-vendors");

const efforts = ["off", "low", "high", "max"];
const defaultEffort = "low";
const zhipu = ["zhipu", "zhipu-coding"];
const controllable = [...zhipu, "deepseek", "qwen", "qwen-coding"];

// GLM-5.3, GLM-5.3-Flash, GLM-5.3-FlashX, GLM-5.4 … refuse to stop thinking.
const alwaysThinks = (model) =>
  /^glm-5\.[34](?:$|[.-])/i.test(String(model || "").trim());

// Extra fields for the /chat/completions body, or {} when there is nothing
// the vendor accepts.
function thinkingBody(baseUrl, model, effort) {
  const id = vendorForBaseUrl(baseUrl)?.id;
  if (!id || !efforts.includes(effort)) return {};
  if (zhipu.includes(id)) {
    if (alwaysThinks(model))
      return { reasoning_effort: effort === "off" ? "low" : effort };
    return effort === "off" ? { thinking: { type: "disabled" } } : {};
  }
  if (effort !== "off") return {};
  if (id === "deepseek") return { thinking: { type: "disabled" } };
  if (["qwen", "qwen-coding"].includes(id)) return { enable_thinking: false };
  return {};
}

// Whether Settings should offer the choice for this address at all.
const supportsEffort = (baseUrl) =>
  controllable.includes(vendorForBaseUrl(baseUrl)?.id);

module.exports = { efforts, defaultEffort, thinkingBody, supportsEffort };
