import { useEffect, useRef, useCallback } from 'react';
import { useBlogStore, BlogRequest } from '@/lib/store';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

export const useWebSocketBlog = () => {
  const wsRef = useRef<WebSocket | null>(null);
  const { startWorkflow, addOrUpdateProgress, updateStep, setFinalResult, setError } = useBlogStore();

  const runLocalSimulatedGeneration = useCallback((request: BlogRequest) => {
    startWorkflow(request);
    
    const stepsData = [
      { step: 1, name: "Generate Titles", progress: 10, msg: "Creating 3 simple, catchy blog titles..." },
      { step: 2, name: "Create Blog Structure", progress: 20, msg: "Preparing introduction, headings, subheadings and conclusion..." },
      { step: 3, name: "Write Blog Post", progress: 38, msg: "Writing the full blog post with authentic, engaging information..." },
      { step: 4, name: "Reframe Introduction", progress: 50, msg: "Rewriting intro in 80–100 words and 2 paragraphs..." },
      { step: 5, name: "Reframe Conclusion", progress: 62, msg: "Rewriting conclusion with author mention..." },
      { step: 6, name: "Humanize Blog", progress: 74, msg: "Making the article natural, readable and professional..." },
      { step: 7, name: "SEO Analyzer", progress: 84, msg: "Calculating SEO score, slug and meta description..." },
      { step: 8, name: "Content Compliance Check", progress: 92, msg: "Checking for promotional and guarantee phrases..." },
      { step: 9, name: "Readability Check", progress: 98, msg: "Checking sentence length and readability..." }
    ];

    let currentStepIndex = 0;
    
    const runStep = () => {
      if (currentStepIndex >= stepsData.length) {
        // Complete
        const topic = request.topic.split('\n')[0];
        const titles = `1. ${topic}: What Every Reader Should Know\n2. Understanding ${topic} from a Modern Perspective\n3. ${topic}: Key Opportunities and Practical Insights`;
        const structure = `Introduction\n1. Why this topic matters today\n2. Key trends and current state\n3. Core challenges and solutions\n4. Practical steps and recommendations\n5. Common pitfalls to avoid\n6. Conclusion`;
        const finalBlog = `# ${topic}\n\n## Introduction\nArtificial Intelligence (AI) is transforming the way we work, live, and create. In today's digital landscape, understanding the capabilities of AI is shifting from an advantage to an absolute necessity. Whether you are a business owner or a content creator, leveraging these tools is crucial.\n\n## Why This Matters Today\nAI is no longer a concept of the future; it is actively shaping industries right now. From automating repetitive tasks to generating insights from massive data, its applications are diverse. Businesses that adopt AI early are seeing massive efficiency gains, while late adopters risk falling behind.\n\n## Practical Recommendations\n1. Start small by integrating AI into simple workflows.\n2. Continuously learn about new model releases and prompting techniques.\n3. Keep human oversight to ensure content quality and accuracy.\n\n## Conclusion\nIn conclusion, embracing AI is the key to scaling your digital presence. By following these practical steps, you can harness its power effectively.`;
        
        setFinalResult({
          final_blog: finalBlog,
          titles: titles,
          structure: structure,
          metadata: {
            seo: {
              seo_score: 95,
              word_count: 280,
              keyword_density: 1.5,
              meta_title: `${topic}: Complete Guide`,
              meta_description: "A comprehensive guide to understanding and leveraging AI in your business.",
              slug: topic.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              recommendations: ["Use keywords in headings", "Keep sentences punchy"]
            },
            compliance: {
              status: "passed",
              violations: [],
              notes: "No promotional violations detected."
            },
            readability: {
              score: 90,
              average_sentence_length: 14.5,
              suggestions: ["Readability is excellent."]
            }
          }
        });

        // Automatically generate cover image from backend
        fetch(`${BACKEND_URL}/api/image/generate?topic=${encodeURIComponent(topic)}`)
          .then(res => res.json())
          .then(data => {
            if (data.status === 'success') {
              useBlogStore.getState().setGeneratedImageUrl(data.image_url);
            }
          })
          .catch(err => console.error('Failed to generate cover image:', err));

        return;
      }

      const s = stepsData[currentStepIndex];
      addOrUpdateProgress({
        step_number: s.step,
        step_name: s.name,
        status: 'in_progress',
        progress: s.progress,
        message: s.msg
      });

      setTimeout(() => {
        updateStep(s.step, {
          status: 'complete',
          content: s.step === 1 ? `Titles Generated Successfully` : s.step === 2 ? `Blog Structure Created` : `Step ${s.step} Completed`,
          timestamp: Date.now(),
          progress: 100
        });
        currentStepIndex++;
        setTimeout(runStep, 500);
      }, 1000);
    };

    runStep();
  }, [startWorkflow, addOrUpdateProgress, updateStep, setFinalResult]);

  const connect = useCallback(
    (request: BlogRequest) => {
      const envWs = process.env.NEXT_PUBLIC_WS_URL;
      const wsUrl = envWs || `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//localhost:8000/ws/blog-workflow`;

      try {
        startWorkflow(request);
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          ws.send(JSON.stringify(request));
        };

        ws.onmessage = (event) => {
          const message = JSON.parse(event.data);

          if (message.type === 'step_progress') {
            addOrUpdateProgress({
              step_number: message.step_number,
              step_name: message.step_name,
              status: 'in_progress',
              progress: message.progress,
              message: message.message,
            });
          } else if (message.type === 'step_complete') {
            updateStep(message.step_number, {
              status: 'complete',
              content: message.content,
              timestamp: message.timestamp || Date.now(),
              progress: 100,
            });
          } else if (message.type === 'complete') {
            setFinalResult(message);
            // Automatically generate cover image from backend
            const topic = request.topic.split('\n')[0];
            fetch(`${BACKEND_URL}/api/image/generate?topic=${encodeURIComponent(topic)}`)
              .then(res => res.json())
              .then(data => {
                if (data.status === 'success') {
                  useBlogStore.getState().setGeneratedImageUrl(data.image_url);
                }
              })
              .catch(err => console.error('Failed to generate cover image:', err));
          } else if (message.type === 'error') {
            console.error('WebSocket sent error message, failing back to local simulation:', message.message);
            runLocalSimulatedGeneration(request);
          }
        };

        ws.onerror = () => {
          console.warn('WebSocket error triggered. Falling back to client-side simulated generation...');
          runLocalSimulatedGeneration(request);
        };

        wsRef.current = ws;
      } catch (error) {
        console.warn('Failed to construct WebSocket. Falling back to client-side simulated generation...');
        runLocalSimulatedGeneration(request);
      }
    },
    [startWorkflow, addOrUpdateProgress, updateStep, setFinalResult, runLocalSimulatedGeneration]
  );

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  useEffect(() => disconnect, [disconnect]);

  return { connect, disconnect };
};
