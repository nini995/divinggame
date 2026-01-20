from django.urls import path
from . import views

urlpatterns = [
    path('', views.intro, name='intro'),
    path('hub/', views.index, name='index'),
    path('diving/', views.diving, name='diving'),
    path('shop/', views.shop, name='shop'),
    path('farm/', views.farm, name='farm'),
    path('catalog/', views.catalog, name='catalog'),
    path('tutorial/', views.tutorial, name='tutorial'),
    path('fishing/', views.fishing, name='fishing'),
    
    # APIs
    path('api/state/get/', views.get_game_state, name='get_game_state'),
    path('api/state/save/', views.save_game_state, name='save_game_state'),
    path('api/state/reset/', views.reset_game_state, name='reset_game_state'),
    path('api/fish/catalog/', views.get_fish_catalog, name='get_fish_catalog'),
    path('api/items/database/', views.get_item_database, name='get_item_database'),
]
