import requests
from bs4 import BeautifulSoup
import time
from urllib.parse import urljoin, urlparse
import os
from backend.src.models.policy import Policy
from backend.src.models.policy_document import PolicyDocument
from backend.src import db

class PolicyCrawler:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        })
    
    def crawl_policy_website(self, policy_url, policy_id):
        """Crawl a policy website and extract content"""
        try:
            # Get the webpage
            response = self.session.get(policy_url, timeout=30)
            response.raise_for_status()
            
            # Parse HTML
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Extract text content
            # Remove script and style elements
            for script in soup(["script", "style"]):
                script.decompose()
            
            # Get text content
            text_content = soup.get_text()
            
            # Clean up text
            lines = (line.strip() for line in text_content.splitlines())
            chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
            text_content = ' '.join(chunk for chunk in chunks if chunk)
            
            # Save to file
            filename = f"policy_{policy_id}_{int(time.time())}.txt"
            file_path = os.path.join("data", "policies", filename)
            
            # Create directory if it doesn't exist
            os.makedirs(os.path.dirname(file_path), exist_ok=True)
            
            # Write content to file
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(text_content)
            
            # Update policy record
            policy = Policy.query.get(policy_id)
            if policy:
                policy.last_crawled = time.time()
                db.session.commit()
            
            # Create policy document record
            policy_doc = PolicyDocument(
                policy_id=policy_id,
                file_name=filename,
                file_path=file_path,
                group_id=1  # Default group ID
            )
            db.session.add(policy_doc)
            db.session.commit()
            
            return {
                'success': True,
                'file_path': file_path,
                'policy_doc_id': policy_doc.id
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }
    
    def crawl_multiple_policies(self, policy_urls):
        """Crawl multiple policy websites"""
        results = []
        
        for policy_url in policy_urls:
            # Check if policy exists in database
            policy = Policy.query.filter_by(url=policy_url).first()
            
            if not policy:
                # Create new policy record
                policy = Policy(
                    url=policy_url,
                    name=urlparse(policy_url).netloc
                )
                db.session.add(policy)
                db.session.commit()
            
            # Crawl the policy website
            result = self.crawl_policy_website(policy_url, policy.id)
            result['policy_url'] = policy_url
            results.append(result)
            
            # Add delay to be respectful to servers
            time.sleep(1)
        
        return results

# Example usage
def create_policy_crawler():
    """Factory function to create policy crawler"""
    return PolicyCrawler()