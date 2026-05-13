async function generateContent() {
  const topic    = document.getElementById('topic').value.trim();
  const industry = document.getElementById('industry').value.trim();
  const voice    = document.getElementById('voice').value;
  const audience = document.getElementById('audience').value.trim();
  const apiKey   = document.getElementById('apikey').value.trim();

  if (!topic || !industry || !audience || !apiKey) {
    alert('Please fill in all fields and your API key.');
    return;
  }

  document.getElementById('loading').classList.remove('hidden');
  document.getElementById('loading').textContent = '⟳ Researching topic and generating content...';
  document.getElementById('output').classList.add('hidden');
  document.getElementById('generate').disabled = true;

  const prompt = `You are an expert content strategist and copywriter.

First, search the web for current, accurate information about this topic: "${topic}"

Look for:
- Recent trends, statistics, and expert opinions
- Common questions people ask about this topic
- Interesting angles or insights not commonly covered
- Specific details that make content feel authentic and researched

Then use everything you find to first write a solid blog post, and then repurpose that blog post into 5 different content formats.

Content details:
- Topic: ${topic}
- Industry/Niche: ${industry}
- Brand Voice: ${voice}
- Target Audience: ${audience}

You MUST return your response using EXACTLY these section headers in all caps followed by a colon:

RESEARCH SUMMARY:
[2-3 sentences summarizing what you found online about this topic]

BLOG POST:
[A full 600-800 word blog post with a compelling headline, introduction, 3-4 subheadings, and a conclusion. Use the web research to include specific details, stats, and insights.]

LINKEDIN POST:
[A 150-300 word LinkedIn post adapted from the blog post. Start with a strong hook line, use short paragraphs, include 3-5 relevant hashtags at the end.]

TWITTER THREAD:
[A 6-8 tweet Twitter/X thread. Number each tweet. Tweet 1 is the hook. Final tweet is a summary or call to action. Each tweet must be under 280 characters.]

EMAIL NEWSLETTER:
[A complete email newsletter with subject line, preview text, greeting, 3-4 short paragraphs adapted from the blog post, and a clear call to action.]

VIDEO SCRIPT:
[A 60-90 second short-form video script. Include an attention-grabbing opening line, 3-4 key points spoken conversationally, and a strong closing call to action. Add stage directions in brackets like [pause] or [show on screen].]

FAQ:
[5-7 frequently asked questions with detailed answers based on the blog post content. Format as Q: and A: for each.]`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 4000,
        tools: [
          {
            type: 'web_search_20250305',
            name: 'web_search'
          }
        ],
        messages: [{ role: 'user', content: prompt }]
      })
    });

    const data = await response.json();
    console.log('RAW API RESPONSE:', data);

    if (data.error) {
      alert('API Error: ' + data.error.message);
      return;
    }

    const text = data.content
      .map(block => block.type === 'text' ? block.text : '')
      .filter(Boolean)
      .join('\n');

    console.log('FULL RESPONSE TEXT:', text);

    if (!text) {
      alert('No text response received. Check console for details.');
      return;
    }

    const extract = (label, nextLabel) => {
      const upperText = text.toUpperCase();
      const upperLabel = label.toUpperCase();
      const start = upperText.indexOf(upperLabel);
      if (start === -1) return '(not found)';
      const content = text.slice(start + label.length).replace(/^[\s:]+/, '');
      if (!nextLabel) return content.trim();
      const upperContent = content.toUpperCase();
      const end = upperContent.indexOf(nextLabel.toUpperCase());
      return content.slice(0, end === -1 ? content.length : end).trim();
    };

    document.getElementById('research').textContent  = extract('RESEARCH SUMMARY:', 'BLOG POST:');
    document.getElementById('blog').textContent      = extract('BLOG POST:', 'LINKEDIN POST:');
    document.getElementById('linkedin').textContent  = extract('LINKEDIN POST:', 'TWITTER THREAD:');
    document.getElementById('twitter').textContent   = extract('TWITTER THREAD:', 'EMAIL NEWSLETTER:');
    document.getElementById('email').textContent     = extract('EMAIL NEWSLETTER:', 'VIDEO SCRIPT:');
    document.getElementById('video').textContent     = extract('VIDEO SCRIPT:', 'FAQ:');
    document.getElementById('faq').textContent       = extract('FAQ:', null);

    document.getElementById('output').classList.remove('hidden');
    showTab('blog');

  } catch (err) {
    alert('Error: ' + err.message);
    console.error(err);
  } finally {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('generate').disabled = false;
  }
}

function showTab(name) {
  document.querySelectorAll('.tab-content').forEach(el => {
    el.classList.remove('active');
  });
  document.querySelectorAll('.tab-btn').forEach(el => {
    el.classList.remove('active');
  });
  document.getElementById('tab-' + name).classList.add('active');
  event.target.classList.add('active');
}

function copyActive() {
  const activeTab = document.querySelector('.tab-content.active');
  const outputField = activeTab.querySelector('.output-field');
  if (outputField) {
    navigator.clipboard.writeText(outputField.textContent)
      .then(() => alert('Copied to clipboard!'));
  }
}

function copyAll() {
  const sections = [
    { label: 'RESEARCH SUMMARY', id: 'research' },
    { label: 'BLOG POST',        id: 'blog'     },
    { label: 'LINKEDIN POST',    id: 'linkedin' },
    { label: 'TWITTER THREAD',   id: 'twitter'  },
    { label: 'EMAIL NEWSLETTER', id: 'email'    },
    { label: 'VIDEO SCRIPT',     id: 'video'    },
    { label: 'FAQ',              id: 'faq'      },
  ];

  const full = sections
    .map(s => `${s.label}:\n${document.getElementById(s.id).textContent}`)
    .join('\n\n---\n\n');

  navigator.clipboard.writeText(full)
    .then(() => alert('All content copied to clipboard!'));
}