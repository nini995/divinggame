import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'diver_game.settings')
django.setup()

from game.models import Fish, GameItem

def populate():
    # Fish Catalog
    fish_catalog = [
        { 'name': '小丑鱼', 'score': 20, 'speed': 100, 'width': 50, 'height': 40, 'rarity': 15, 'minDepth': 0, 'maxDepth': 1500, 'asset': 'fish2', 'envs': [0], 'desc': '活泼的热带小鱼，常在浅海区域成群出现。' },
        { 'name': '黄碟鱼', 'score': 50, 'speed': 130, 'width': 55, 'height': 50, 'rarity': 12, 'minDepth': 0, 'maxDepth': 1200, 'asset': 'fish9', 'envs': [1], 'desc': '美丽的黄色鱼类，成群在峡谷浅层游动。' },
        { 'name': '红鲷鱼', 'score': 35, 'speed': 120, 'width': 60, 'height': 45, 'rarity': 7, 'minDepth': 800, 'maxDepth': 2500, 'asset': 'fish7', 'envs': [0, 1], 'desc': '分布广泛的红色鱼类，喜欢在中层深度活动。' },
        { 'name': '紫色水母', 'score': 80, 'speed': 70, 'width': 45, 'height': 60, 'rarity': 4, 'minDepth': 1800, 'maxDepth': 3000, 'asset': 'fish3', 'envs': [1], 'desc': '峡谷深处的幽灵，带有轻微毒性，触碰会损失氧气。' },
        { 'name': '狮子鱼', 'score': 150, 'speed': 150, 'width': 70, 'height': 60, 'rarity': 10, 'minDepth': 0, 'maxDepth': 1200, 'asset': 'fish4', 'envs': [2], 'desc': '失落废墟的巡逻者，外形极具侵略性。' },
        { 'name': '深海章鱼', 'score': 400, 'speed': 180, 'width': 80, 'height': 75, 'rarity': 7, 'minDepth': 800, 'maxDepth': 2000, 'asset': 'fish6', 'envs': [2], 'desc': '废墟中的伪装大师，出没于断壁残垣之间。' },
        { 'name': '蓝光鮟鱇', 'score': 700, 'speed': 140, 'width': 90, 'height': 80, 'rarity': 4, 'minDepth': 1500, 'maxDepth': 2500, 'asset': 'fish1', 'envs': [2], 'desc': '废墟深处的永恒明灯，指引着通往深渊的路。' },
        { 'name': '虎头鲨', 'score': 2000, 'speed': 280, 'width': 140, 'height': 70, 'rarity': 1, 'minDepth': 1500, 'maxDepth': 3000, 'asset': 'fish8', 'aggressive': True, 'envs': [0], 'desc': '深海中的凶猛巨兽，只在特定的海湾区域出没。' },
        { 'name': '黑渊鮟鱇', 'score': 3500, 'speed': 220, 'width': 110, 'height': 100, 'rarity': 2, 'minDepth': 2200, 'asset': 'fish5', 'aggressive': True, 'envs': [2], 'desc': '深渊最底层的恐怖化身，传说中的废墟之王。' }
    ]

    for f_data in fish_catalog:
        Fish.objects.update_or_create(name=f_data['name'], defaults=f_data)

    # Item Database
    item_db = {
        '萝卜种子': { 'type': 'seed', 'buy': 10, 'sell': 2, 'desc': '初级种子，成长快' },
        '白萝卜': { 'type': 'crop', 'buy': 30, 'sell': 25, 'desc': '爽脆的白萝卜' },
        '西红柿种子': { 'type': 'seed', 'buy': 50, 'sell': 10, 'desc': '中级种子，产量适中' },
        '西红柿': { 'type': 'crop', 'buy': 120, 'sell': 110, 'desc': '多汁的红西红柿' },
        '神奇南瓜种子': { 'type': 'seed', 'buy': 200, 'sell': 40, 'desc': '高级种子，收益极高' },
        '金南瓜': { 'type': 'crop', 'buy': 600, 'sell': 550, 'desc': '沉甸甸的金色南瓜' },
        
        # Baits - Price increased significantly
        '普通蚯蚓': { 'type': 'bait', 'buy': 200, 'sell': 20, 'desc': '基础鱼饵，现在需要付费获取' },
        '鲜活小虾': { 'type': 'bait', 'buy': 800, 'sell': 80, 'desc': '中级鱼饵，吸引更有趣的东西' },
        '特制闪光饵': { 'type': 'bait', 'buy': 2500, 'sell': 250, 'desc': '顶级鱼饵，垂钓深海瑰宝' },
        
        '沙丁鱼': { 'type': 'fish_surface', 'buy': 40, 'sell': 30, 'desc': '常见的群居小鱼' },
        '小野鱼': { 'type': 'fish_surface', 'buy': 60, 'sell': 45, 'desc': '活泼的淡水小鱼' },
        '鲈鱼': { 'type': 'fish_surface', 'buy': 180, 'sell': 140, 'desc': '肉质鲜美的中型鱼' },
        '蓝唐王鱼': { 'type': 'fish_surface', 'buy': 350, 'sell': 280, 'desc': '色彩斑斓的热带鱼' },
        '金枪鱼': { 'type': 'fish_surface', 'buy': 800, 'sell': 650, 'desc': '游动迅速的大型海鱼' },
        '大马林鱼': { 'type': 'fish_surface', 'buy': 1500, 'sell': 1200, 'desc': '海中的长枪手' },
        '传说中的龙鱼': { 'type': 'fish_surface', 'buy': 5000, 'sell': 4000, 'desc': '极其罕见的神秘生物' },
        
        # New Loot: Trash
        '生锈的易拉罐': { 'type': 'trash', 'buy': 0, 'sell': 5, 'desc': '海洋垃圾，卖给回收站能换几块钱' },
        '破旧的靴子': { 'type': 'trash', 'buy': 0, 'sell': 10, 'desc': '谁丢的靴子？洗洗还能卖点钱' },
        '湿透的报纸': { 'type': 'trash', 'buy': 0, 'sell': 2, 'desc': '已经无法阅读的报纸' },
        
        # New Loot: Treasures
        '珍珠项链': { 'type': 'treasure', 'buy': 0, 'sell': 3000, 'desc': '在深海沉睡已久的珍珠项链，价值连城' },
        '古代金币': { 'type': 'treasure', 'buy': 0, 'sell': 5000, 'desc': '铸造精美的古代硬币，充满历史的气息' },
        '沉没的古董钟': { 'type': 'treasure', 'buy': 0, 'sell': 12000, 'desc': '工艺精湛的古董钟，虽然停了但依然值钱' },

        # New Loot: Drift Bottles (Collection items - Cannot be sold)
        '神秘漂流瓶': { 'type': 'drift_bottle', 'buy': 0, 'sell': None, 'desc': '装着神秘信件的瓶子，承载着远方的思念与秘密' }
    }

    for name, data in item_db.items():
        GameItem.objects.update_or_create(
            name=name,
            defaults={
                'item_type': data['type'],
                'buy_price': data['buy'],
                'sell_price': data['sell'],
                'desc': data['desc']
            }
        )

    # Add deep fish to GameItem too
    for f in fish_catalog:
        GameItem.objects.update_or_create(
            name=f['name'],
            defaults={
                'item_type': 'fish_deep',
                'buy_price': f['score'] * 3,
                'sell_price': int(f['score'] * 1.5),
                'desc': f['desc']
            }
        )

    print("Database populated with premium prices and new loot successfully!")

if __name__ == '__main__':
    populate()
