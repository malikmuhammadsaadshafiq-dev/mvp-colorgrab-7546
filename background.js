chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'pickColor') {
    chrome.tabs.query({active: true, currentWindow: true}, async (tabs) => {
      if (!tabs[0]) {
        sendResponse({error: 'No active tab found'});
        return;
      }
      
      try {
        const results = await chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          func: async () => {
            try {
              if (!window.EyeDropper) {
                return {error: 'EyeDropper API not available in this browser'};
              }
              const eyeDropper = new EyeDropper();
              const result = await eyeDropper.open();
              return {
                color: result.sRGBHex,
                url: window.location.href
              };
            } catch (e) {
              return {error: e.message || 'User canceled selection'};
            }
          }
        });
        
        if (results && results[0] && results[0].result) {
          sendResponse(results[0].result);
        } else {
          sendResponse({error: 'No result from eyeDropper'});
        }
      } catch (err) {
        sendResponse({error: err.message});
      }
    });
    return true;
  }
});