import chromadb
from chromadb.utils import embedding_functions
import os
from backend.src.models.policy_document import PolicyDocument
from backend.src import db

class PolicyDocVectorService:
    def __init__(self):
        # Initialize Chroma client
        self.client = chromadb.PersistentClient(path="data/chroma")
        
        # Create or get collection
        self.collection = self.client.get_or_create_collection(
            name="policy_documents",
            embedding_function=embedding_functions.SentenceTransformerEmbeddingFunction(
                model_name="bge-small-zh-v1.5"
            )
        )
    
    def add_document(self, policy_doc_id, content):
        """Add a policy document to the vector database"""
        try:
            # Add document to collection
            self.collection.add(
                documents=[content],
                ids=[str(policy_doc_id)],
                metadatas=[{"policy_doc_id": policy_doc_id}]
            )
            
            # Update policy document record with vector ID
            policy_doc = PolicyDocument.query.get(policy_doc_id)
            if policy_doc:
                policy_doc.vector_id = str(policy_doc_id)
                db.session.commit()
            
            return {
                'success': True,
                'vector_id': str(policy_doc_id)
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }
    
    def search_similar(self, query, top_k=5):
        """Search for similar policy documents"""
        try:
            # Search for similar documents
            results = self.collection.query(
                query_texts=[query],
                n_results=top_k
            )
            
            # Format results
            formatted_results = []
            for i, doc_id in enumerate(results['ids'][0]):
                # Get policy document record
                policy_doc = PolicyDocument.query.get(int(doc_id))
                
                if policy_doc:
                    formatted_results.append({
                        'id': policy_doc.id,
                        'policy_id': policy_doc.policy_id,
                        'file_name': policy_doc.file_name,
                        'similarity': results['distances'][0][i],
                        'content': results['documents'][0][i][:200] + "..."  # First 200 chars
                    })
            
            return {
                'success': True,
                'results': formatted_results
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }
    
    def delete_document(self, vector_id):
        """Delete a policy document from the vector database"""
        try:
            self.collection.delete(ids=[vector_id])
            return {
                'success': True
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

# Factory function to create vector service
def create_vector_service():
    """Factory function to create policy document vector service"""
    return PolicyDocVectorService()