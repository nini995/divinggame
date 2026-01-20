from django.db import models
from django.contrib.auth.models import User

class PlayerData(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True)
    money = models.IntegerField(default=0)
    day = models.IntegerField(default=1)
    # Using JSONField for simplicity in migrating the inventory and equipment
    inventory = models.JSONField(default=dict)
    equipment = models.JSONField(default=dict)
    collection = models.JSONField(default=list)
    farm = models.JSONField(default=list)
    has_seen_intro = models.BooleanField(default=False)

    def __str__(self):
        return f"Player Data {self.id}"

class Fish(models.Model):
    name = models.CharField(max_length=100)
    score = models.IntegerField()
    speed = models.IntegerField()
    width = models.IntegerField()
    height = models.IntegerField()
    rarity = models.IntegerField()
    minDepth = models.IntegerField()
    maxDepth = models.IntegerField(null=True, blank=True)
    asset = models.CharField(max_length=100)
    envs = models.JSONField() # List of environment indices
    aggressive = models.BooleanField(default=False)
    desc = models.TextField()

    def __str__(self):
        return self.name

class GameItem(models.Model):
    name = models.CharField(max_length=100)
    item_type = models.CharField(max_length=50) # seed, crop, bait, fish_surface, etc.
    buy_price = models.IntegerField(null=True, blank=True)
    sell_price = models.IntegerField(null=True, blank=True)
    desc = models.TextField()

    def __str__(self):
        return self.name
