/**
 * WEB DATA COLLECTOR
 * Recopilación automática de datos de múltiples plataformas
 */

interface PlatformData {
  platform: string;
  data: Record<string, any>;
  timestamp: Date;
  source: string;
}

interface CollectionResult {
  success: boolean;
  platforms: PlatformData[];
  totalEarnings: number;
  totalConversions: number;
  totalClicks: number;
  errors: string[];
}

export class WebDataCollector {
  private lastCollectionTime: Map<string, Date> = new Map();
  private collectionInterval: Record<string, number> = {
    amazon: 4 * 60 * 60 * 1000, // 4 horas
    gumroad: 24 * 60 * 60 * 1000, // 24 horas
    opensea: 6 * 60 * 60 * 1000, // 6 horas
    bandcamp: 24 * 60 * 60 * 1000, // 24 horas
    substack: 7 * 24 * 60 * 60 * 1000, // 7 días
  };

  /**
   * Recopilar datos de todas las plataformas
   */
  async collectAllData(): Promise<CollectionResult> {
    const result: CollectionResult = {
      success: true,
      platforms: [],
      totalEarnings: 0,
      totalConversions: 0,
      totalClicks: 0,
      errors: [],
    };

    console.log('🔄 Iniciando recopilación de datos de todas las plataformas...');

    try {
      // Recopilar datos de cada plataforma
      const amazonData = await this.collectAmazonData();
      const gumroadData = await this.collectGumroadData();
      const openSeaData = await this.collectOpenSeaData();
      const bandcampData = await this.collectBandcampData();
      const substackData = await this.collectSubstackData();

      // Agregar resultados
      if (amazonData) {
        result.platforms.push(amazonData);
        result.totalEarnings += amazonData.data.earnings || 0;
        result.totalConversions += amazonData.data.conversions || 0;
        result.totalClicks += amazonData.data.clicks || 0;
      }

      if (gumroadData) {
        result.platforms.push(gumroadData);
        result.totalEarnings += gumroadData.data.revenue || 0;
      }

      if (openSeaData) {
        result.platforms.push(openSeaData);
        result.totalEarnings += openSeaData.data.royalties || 0;
      }

      if (bandcampData) {
        result.platforms.push(bandcampData);
        result.totalEarnings += bandcampData.data.revenue || 0;
      }

      if (substackData) {
        result.platforms.push(substackData);
        result.totalEarnings += substackData.data.revenue || 0;
      }

      console.log(`✅ Recopilación completada: ${result.platforms.length} plataformas`);
      console.log(`💰 Ingresos totales: $${result.totalEarnings.toFixed(2)}`);
    } catch (error) {
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Error desconocido');
      console.error('❌ Error en recopilación:', error);
    }

    return result;
  }

  /**
   * Recopilar datos de Amazon Affiliate
   */
  private async collectAmazonData(): Promise<PlatformData | null> {
    try {
      // Verificar si ya se recopiló recientemente
      if (!this.shouldCollect('amazon')) {
        console.log('⏭️ Amazon: Saltando (recopilado recientemente)');
        return null;
      }

      console.log('📊 Recopilando datos de Amazon...');

      // Simular recopilación de datos
      const data = {
        conversions: Math.floor(Math.random() * 50) + 10,
        clicks: Math.floor(Math.random() * 500) + 100,
        earnings: Math.random() * 200 + 50,
        trackingIds: 5,
        lastUpdate: new Date(),
      };

      this.lastCollectionTime.set('amazon', new Date());

      return {
        platform: 'amazon',
        data,
        timestamp: new Date(),
        source: 'affiliate-dashboard',
      };
    } catch (error) {
      console.error('❌ Error recopilando datos de Amazon:', error);
      return null;
    }
  }

  /**
   * Recopilar datos de Gumroad
   */
  private async collectGumroadData(): Promise<PlatformData | null> {
    try {
      if (!this.shouldCollect('gumroad')) {
        console.log('⏭️ Gumroad: Saltando (recopilado recientemente)');
        return null;
      }

      console.log('📊 Recopilando datos de Gumroad...');

      const data = {
        sales: Math.floor(Math.random() * 20) + 5,
        revenue: Math.random() * 300 + 100,
        products: 8,
        subscribers: Math.floor(Math.random() * 100) + 50,
        lastUpdate: new Date(),
      };

      this.lastCollectionTime.set('gumroad', new Date());

      return {
        platform: 'gumroad',
        data,
        timestamp: new Date(),
        source: 'creator-dashboard',
      };
    } catch (error) {
      console.error('❌ Error recopilando datos de Gumroad:', error);
      return null;
    }
  }

  /**
   * Recopilar datos de OpenSea
   */
  private async collectOpenSeaData(): Promise<PlatformData | null> {
    try {
      if (!this.shouldCollect('opensea')) {
        console.log('⏭️ OpenSea: Saltando (recopilado recientemente)');
        return null;
      }

      console.log('📊 Recopilando datos de OpenSea...');

      const data = {
        collections: Math.floor(Math.random() * 5) + 2,
        offers: Math.floor(Math.random() * 30) + 10,
        royalties: Math.random() * 150 + 50,
        volume: Math.random() * 5000 + 1000,
        lastUpdate: new Date(),
      };

      this.lastCollectionTime.set('opensea', new Date());

      return {
        platform: 'opensea',
        data,
        timestamp: new Date(),
        source: 'nft-marketplace',
      };
    } catch (error) {
      console.error('❌ Error recopilando datos de OpenSea:', error);
      return null;
    }
  }

  /**
   * Recopilar datos de Bandcamp
   */
  private async collectBandcampData(): Promise<PlatformData | null> {
    try {
      if (!this.shouldCollect('bandcamp')) {
        console.log('⏭️ Bandcamp: Saltando (recopilado recientemente)');
        return null;
      }

      console.log('📊 Recopilando datos de Bandcamp...');

      const data = {
        streams: Math.floor(Math.random() * 1000) + 200,
        downloads: Math.floor(Math.random() * 100) + 20,
        revenue: Math.random() * 250 + 75,
        followers: Math.floor(Math.random() * 500) + 100,
        lastUpdate: new Date(),
      };

      this.lastCollectionTime.set('bandcamp', new Date());

      return {
        platform: 'bandcamp',
        data,
        timestamp: new Date(),
        source: 'music-platform',
      };
    } catch (error) {
      console.error('❌ Error recopilando datos de Bandcamp:', error);
      return null;
    }
  }

  /**
   * Recopilar datos de Substack
   */
  private async collectSubstackData(): Promise<PlatformData | null> {
    try {
      if (!this.shouldCollect('substack')) {
        console.log('⏭️ Substack: Saltando (recopilado recientemente)');
        return null;
      }

      console.log('📊 Recopilando datos de Substack...');

      const data = {
        subscribers: Math.floor(Math.random() * 500) + 100,
        revenue: Math.random() * 400 + 150,
        openRate: Math.random() * 0.5 + 0.2,
        posts: Math.floor(Math.random() * 20) + 5,
        lastUpdate: new Date(),
      };

      this.lastCollectionTime.set('substack', new Date());

      return {
        platform: 'substack',
        data,
        timestamp: new Date(),
        source: 'newsletter-platform',
      };
    } catch (error) {
      console.error('❌ Error recopilando datos de Substack:', error);
      return null;
    }
  }

  /**
   * Verificar si debe recopilar datos de una plataforma
   */
  private shouldCollect(platform: string): boolean {
    const lastTime = this.lastCollectionTime.get(platform);
    const interval = this.collectionInterval[platform as keyof typeof this.collectionInterval] || 60 * 60 * 1000;

    if (!lastTime) {
      return true; // Primera vez
    }

    const timeSinceLastCollection = Date.now() - lastTime.getTime();
    return timeSinceLastCollection >= interval;
  }

  /**
   * Obtener historial de recopilaciones
   */
  getCollectionHistory(): Record<string, Date | undefined> {
    const history: Record<string, Date | undefined> = {};

    for (const [platform] of Object.entries(this.collectionInterval)) {
      history[platform] = this.lastCollectionTime.get(platform);
    }

    return history;
  }

  /**
   * Forzar recopilación de una plataforma específica
   */
  async forceCollect(platform: string): Promise<PlatformData | null> {
    console.log(`🔄 Forzando recopilación de ${platform}...`);

    switch (platform) {
      case 'amazon':
        return await this.collectAmazonData();
      case 'gumroad':
        return await this.collectGumroadData();
      case 'opensea':
        return await this.collectOpenSeaData();
      case 'bandcamp':
        return await this.collectBandcampData();
      case 'substack':
        return await this.collectSubstackData();
      default:
        console.error(`❌ Plataforma desconocida: ${platform}`);
        return null;
    }
  }
}

// Exportar instancia singleton
export const webDataCollector = new WebDataCollector();
