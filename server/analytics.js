// Analytics and reporting module
const { dbOperations } = require('./database');

const analytics = {
  // Get order statistics for a date range
  getOrderStats: (startDate, endDate) => {
    const start = startDate || new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
    const end = endDate || new Date(new Date().setHours(23, 59, 59, 999)).toISOString();
    
    const orders = dbOperations.getAllOrders();
    const filteredOrders = orders.filter(order => {
      const orderDate = new Date(order.created_at);
      return orderDate >= new Date(start) && orderDate <= new Date(end);
    });
    
    const stats = {
      total: filteredOrders.length,
      pending: filteredOrders.filter(o => o.status === 'pending').length,
      acknowledged: filteredOrders.filter(o => o.status === 'acknowledged').length,
      preparing: filteredOrders.filter(o => o.status === 'preparing').length,
      completed: filteredOrders.filter(o => o.status === 'completed').length,
      cancelled: filteredOrders.filter(o => o.status === 'cancelled').length,
      totalItems: filteredOrders.reduce((sum, order) => {
        return sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0);
      }, 0)
    };
    
    return stats;
  },
  
  // Get popular items
  getPopularItems: (limit = 10) => {
    const orders = dbOperations.getAllOrders();
    const itemCounts = {};
    
    orders.forEach(order => {
      if (order.status !== 'cancelled') {
        order.items.forEach(item => {
          if (!itemCounts[item.name]) {
            itemCounts[item.name] = 0;
          }
          itemCounts[item.name] += item.quantity;
        });
      }
    });
    
    return Object.entries(itemCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([name, count]) => ({ name, count }));
  },
  
  // Get average order processing time
  getAverageProcessingTime: () => {
    const orders = dbOperations.getAllOrders()
      .filter(o => o.status === 'completed');
    
    if (orders.length === 0) return 0;
    
    const totalTime = orders.reduce((sum, order) => {
      const created = new Date(order.created_at);
      const updated = new Date(order.updated_at);
      return sum + (updated - created);
    }, 0);
    
    return Math.round(totalTime / orders.length / 1000 / 60); // in minutes
  },
  
  // Get hourly order distribution
  getHourlyDistribution: () => {
    const orders = dbOperations.getAllOrders();
    const hourly = Array(24).fill(0);
    
    orders.forEach(order => {
      const hour = new Date(order.created_at).getHours();
      hourly[hour]++;
    });
    
    return hourly.map((count, hour) => ({
      hour: `${hour}:00`,
      count
    }));
  },
  
  // Get daily summary
  getDailySummary: () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const stats = analytics.getOrderStats(today.toISOString());
    const avgTime = analytics.getAverageProcessingTime();
    const popularItems = analytics.getPopularItems(5);
    
    return {
      date: today.toISOString().split('T')[0],
      stats,
      avgProcessingTime: avgTime,
      popularItems
    };
  }
};

module.exports = analytics;
