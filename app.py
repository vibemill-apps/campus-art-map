import os
from flask import Flask, render_template, jsonify, request, session, redirect, url_for
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'dev-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///art.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

class ArtPoint(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    lat = db.Column(db.Float, nullable=False)
    lng = db.Column(db.Float, nullable=False)
    name = db.Column(db.String(200), nullable=False)
    artist = db.Column(db.String(200), default='Unknown')
    description = db.Column(db.Text, default='')
    category = db.Column(db.String(50), default='mural')
    accessibility = db.Column(db.String(50), default='public')
    date_submitted = db.Column(db.DateTime, default=datetime.utcnow)
    verified = db.Column(db.Boolean, default=False)

with app.app_context():
    db.create_all()
    if ArtPoint.query.count() == 0:
        seed = [
            {"lat": 38.0336, "lng": -78.5080, "name": "Downtown Mural", "artist": "Local Artist", "description": "Vibrant mural on Main Street.", "category": "mural", "accessibility": "public", "verified": True},
            {"lat": 38.0340, "lng": -78.5090, "name": "Iron Sculpture", "artist": "Jane Smith", "description": "Abstract iron sculpture in the park.", "category": "sculpture", "accessibility": "public", "verified": True},
            {"lat": 38.0325, "lng": -78.5075, "name": "Campus Mosaic", "artist": "Art Department", "description": "Student-made tile mosaic.", "category": "mosaic", "accessibility": "wheelchair", "verified": False},
        ]
        for s in seed:
            p = ArtPoint(
                lat=s['lat'],
                lng=s['lng'],
                name=s['name'],
                artist=s['artist'],
                description=s['description'],
                category=s['category'],
                accessibility=s['accessibility'],
                verified=s['verified']
            )
            db.session.add(p)
        db.session.commit()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/points')
def get_points():
    category_filter = request.args.get('category')
    query = ArtPoint.query
    if category_filter and category_filter != 'all':
        query = query.filter_by(category=category_filter)
    points = query.all()
    return jsonify([{
        'id': p.id,
        'lat': p.lat,
        'lng': p.lng,
        'name': p.name,
        'artist': p.artist,
        'description': p.description,
        'category': p.category,
        'accessibility': p.accessibility,
        'date_submitted': p.date_submitted.isoformat() if p.date_submitted else None,
        'verified': p.verified
    } for p in points])

@app.route('/api/points', methods=['POST'])
def add_point():
    data = request.get_json()
    if not data or 'lat' not in data or 'lng' not in data or 'name' not in data:
        return jsonify({'error': 'Missing required fields (lat, lng, name)'}), 400
    new_point = ArtPoint(
        lat=data['lat'],
        lng=data['lng'],
        name=data['name'],
        artist=data.get('artist', 'Unknown'),
        description=data.get('description', ''),
        category=data.get('category', 'mural'),
        accessibility=data.get('accessibility', 'public'),
        verified=False
    )
    db.session.add(new_point)
    db.session.commit()
    return jsonify({'id': new_point.id}), 201

if __name__ == '__main__':
    app.run(debug=True)
# good enough
# idk
