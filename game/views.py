from django.shortcuts import render, redirect
from django.http import JsonResponse
from .models import PlayerData, Fish, GameItem
import json

def index(request):
    return render(request, 'game/index.html')

def intro(request):
    # Server-side redirect to prevent flashing intro for returning players
    player_data, created = PlayerData.objects.get_or_create(id=1)
    if player_data.has_seen_intro:
        return redirect('index')
    return render(request, 'game/intro.html')

def diving(request):
    return render(request, 'game/diving.html')

def shop(request):
    return render(request, 'game/shop.html')

def farm(request):
    return render(request, 'game/farm.html')

def catalog(request):
    return render(request, 'game/catalog.html')

def tutorial(request):
    return render(request, 'game/tutorial.html')

def fishing(request):
    return render(request, 'game/fishing.html')

# API Views
def get_game_state(request):
    # For now, we use a single global player data if no user is authenticated
    # Ideally, each user has their own state.
    player_data, created = PlayerData.objects.get_or_create(id=1)
    
    data = {
        'money': player_data.money,
        'day': player_data.day,
        'inventory': player_data.inventory,
        'equipment': player_data.equipment,
        'collection': player_data.collection,
        'farm': player_data.farm,
        'hasSeenIntro': player_data.has_seen_intro
    }
    return JsonResponse(data)

def save_game_state(request):
    if request.method == 'POST':
        try:
            body = json.loads(request.body)
            player_data, created = PlayerData.objects.get_or_create(id=1)
            player_data.money = body.get('money', player_data.money)
            player_data.day = body.get('day', player_data.day)
            player_data.inventory = body.get('inventory', player_data.inventory)
            player_data.equipment = body.get('equipment', player_data.equipment)
            player_data.collection = body.get('collection', player_data.collection)
            player_data.farm = body.get('farm', player_data.farm)
            player_data.has_seen_intro = body.get('hasSeenIntro', player_data.has_seen_intro)
            player_data.save()
            return JsonResponse({'status': 'success'})
        except Exception as e:
            return JsonResponse({'status': 'error', 'message': str(e)}, status=400)
    return JsonResponse({'status': 'error', 'message': 'Invalid request method'}, status=405)

def reset_game_state(request):
    if request.method == 'POST':
        try:
            # Hard reset: Delete the record and recreate with defaults
            PlayerData.objects.filter(id=1).delete()
            PlayerData.objects.create(
                id=1,
                money=0,
                day=1,
                inventory={},
                equipment={
                    'harpoonLevel': 1,
                    'hasGun': False,
                    'backpackLevel': 0
                },
                collection=[],
                farm=[None] * 9,
                has_seen_intro=False
            )
            return JsonResponse({'status': 'success'})
        except Exception as e:
            return JsonResponse({'status': 'error', 'message': str(e)}, status=400)
    return JsonResponse({'status': 'error', 'message': 'Invalid request method'}, status=405)

def get_fish_catalog(request):
    fishes = Fish.objects.all()
    catalog = []
    for f in fishes:
        catalog.append({
            'name': f.name,
            'score': f.score,
            'speed': f.speed,
            'width': f.width,
            'height': f.height,
            'rarity': f.rarity,
            'minDepth': f.minDepth,
            'maxDepth': f.maxDepth,
            'asset': f.asset,
            'envs': f.envs,
            'aggressive': f.aggressive,
            'desc': f.desc
        })
    return JsonResponse(catalog, safe=False)

def get_item_database(request):
    items = GameItem.objects.all()
    database = {}
    for item in items:
        database[item.name] = {
            'type': item.item_type,
            'buy': item.buy_price,
            'sell': item.sell_price,
            'desc': item.desc
        }
    return JsonResponse(database)
