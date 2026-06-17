import urllib.request
import xml.etree.ElementTree as ET
import re
from flask import Flask, jsonify, render_template, request
from bs4 import BeautifulSoup

app = Flask(__name__)

def generate_tweet_text(date_str, section_type, plain_text, link_url):
    # Format: "BigQuery Update (June 16, 2026) [Feature]:\n• Update detail...\n\n#BigQuery #GoogleCloud <link>"
    header = f"BigQuery Update ({date_str}) [{section_type}]:\n"
    # X/Twitter shortens all links to 23 characters, but we also include some hashtags
    hashtags = "\n#BigQuery #GoogleCloud"
    
    # Budget 23 chars for link, plus formatting newlines/spaces
    reserved_length = len(header) + len(hashtags) + 23 + 4 
    max_body_len = 280 - reserved_length
    
    body = plain_text
    if len(body) > max_body_len:
        body = body[:max_body_len - 3].strip() + "..."
        
    return f"{header}{body}{hashtags}\n{link_url}"

def create_section(date_str, link_url, section_type, elements):
    # Reconstruct the HTML content
    html_content = "".join(str(el) for el in elements)
    
    # Parse text content from HTML and format nice bullet points
    soup = BeautifulSoup(html_content, 'html.parser')
    text_parts = []
    
    for el in soup.children:
        if el.name in ['p', 'div']:
            text_parts.append(el.get_text().strip())
        elif el.name in ['ul', 'ol']:
            for li in el.find_all('li'):
                text_parts.append(f"• {li.get_text().strip()}")
        elif isinstance(el, str) and el.strip():
            text_parts.append(el.strip())
            
    plain_text = "\n".join(part for part in text_parts if part)
    
    # Generate a unique ID for the frontend selection
    sec_id = f"{date_str.replace(' ', '_')}_{section_type.replace(' ', '_')}"
    sec_id = re.sub(r'[^a-zA-Z0-9_-]', '', sec_id)
    
    tweet_text = generate_tweet_text(date_str, section_type, plain_text, link_url)
    
    return {
        'id': sec_id,
        'type': section_type,
        'html': html_content,
        'text': plain_text,
        'tweet_text': tweet_text
    }

def fetch_and_parse_feed():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url,
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityFeedReader/1.0'}
    )
    
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
        
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = []
    
    for entry in root.findall('atom:entry', ns):
        title_elem = entry.find('atom:title', ns)
        date_str = title_elem.text if title_elem is not None else ""
        
        updated_elem = entry.find('atom:updated', ns)
        updated_str = updated_elem.text if updated_elem is not None else ""
        
        # Link mapping
        link_elem = entry.find("atom:link[@rel='alternate']", ns)
        if link_elem is None:
            link_elem = entry.find("atom:link", ns)
        link_url = link_elem.attrib.get('href', '') if link_elem is not None else ""
        
        content_elem = entry.find('atom:content', ns)
        content_html = content_elem.text if content_elem is not None else ""
        
        sections = []
        if content_html:
            soup = BeautifulSoup(content_html, 'html.parser')
            
            current_type = "General"
            current_elements = []
            
            for child in soup.children:
                if child.name == 'h3':
                    if current_elements:
                        sections.append(create_section(date_str, link_url, current_type, current_elements))
                        current_elements = []
                    current_type = child.get_text().strip()
                elif child.name in ['p', 'ul', 'ol', 'div']:
                    current_elements.append(child)
                elif isinstance(child, str) and child.strip():
                    # Add loose text content if relevant
                    span = soup.new_tag('span')
                    span.string = child.strip()
                    current_elements.append(span)
            
            if current_elements or current_type != "General":
                sections.append(create_section(date_str, link_url, current_type, current_elements))
                
        if not sections and content_html:
            soup = BeautifulSoup(content_html, 'html.parser')
            sections.append(create_section(date_str, link_url, "Update", list(soup.children)))
            
        entries.append({
            'date': date_str,
            'updated': updated_str,
            'link': link_url,
            'sections': sections
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        data = fetch_and_parse_feed()
        return jsonify({
            'success': True,
            'data': data
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=8080)
