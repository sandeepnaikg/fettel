async function openAIStudyJson(parts, system, signal, request) {
  const content = parts.map(({ text, inlineData }) => {
    if (!inlineData) return { type: 'input_text', text }
    const dataUrl = `data:${inlineData.mimeType};base64,${inlineData.data}`
    if (inlineData.mimeType === 'application/pdf') {
      return { type: 'input_file', filename: 'study-source.pdf', file_data: dataUrl }
    }
    return { type: 'input_image', image_url: dataUrl, detail: 'auto' }
  })

  const result = await request(
    'https://api.openai.com/v1/responses',
    { Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}` },
    {
      model: process.env.TARA_OPENAI_MODEL?.trim() || 'gpt-5-mini',
      instructions: `${system} Return valid JSON.`,
      input: [{ role: 'user', content }],
      text: { format: { type: 'json_object' } },
      store: false,
      max_output_tokens: 8192,
    },
    signal,
  )

  return result.output?.filter(({ type }) => type === 'message')
    .flatMap(({ content: parts }) => parts ?? [])
    .filter(({ type }) => type === 'output_text')
    .map(({ text }) => text ?? '')
    .join('\n')
    .trim()
}

module.exports = { openAIStudyJson }
