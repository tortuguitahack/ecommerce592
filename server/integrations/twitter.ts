/**
 * INTEGRACIÓN TWITTER/X
 * Publicación automática de resultados y métricas
 */

import axios from 'axios';
import credentials from '../../config/credentials';

const TWITTER_API = 'https://api.twitter.com/2';

/**
 * Publicar tweet
 */
export async function postTweet(text: string) {
  try {
    const response = await axios.post(
      `${TWITTER_API}/tweets`,
      { text },
      {
        headers: {
          Authorization: `Bearer ${credentials.twitter.bearerToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('✅ Tweet publicado exitosamente');
    return response.data;
  } catch (error) {
    console.error('❌ Error publicando tweet:', error);
    throw error;
  }
}

/**
 * Publicar tweet con resultado de workflow
 */
export async function postWorkflowResult(workflowName: string, earnings: number, status: 'success' | 'error') {
  const emoji = status === 'success' ? '✅' : '❌';
  const text = `${emoji} ${workflowName} completado\n💰 Ingresos: $${earnings.toFixed(2)}\n#Automatización #Ingresos`;

  return await postTweet(text);
}

/**
 * Publicar tweet con resumen diario
 */
export async function postDailySummary(totalEarnings: number, workflowCount: number) {
  const text = `📊 Resumen Diario de Ingresos Pasivos\n💵 Total: $${totalEarnings.toFixed(2)}\n🔄 Workflows: ${workflowCount}\n📈 Promedio: $${(totalEarnings / workflowCount).toFixed(2)}\n\n#AutonomíaFinanciera #Ecosistema`;

  return await postTweet(text);
}

/**
 * Publicar tweet con hito de ingresos
 */
export async function postMilestoneAnnouncement(totalEarnings: number) {
  let milestone = '';
  if (totalEarnings >= 100000) milestone = '🎉 $100K en ingresos pasivos alcanzados!';
  else if (totalEarnings >= 50000) milestone = '🎊 $50K en ingresos pasivos alcanzados!';
  else if (totalEarnings >= 10000) milestone = '🚀 $10K en ingresos pasivos alcanzados!';
  else if (totalEarnings >= 5000) milestone = '⭐ $5K en ingresos pasivos alcanzados!';
  else return null;

  const text = `${milestone}\n\n💰 Ecosistema de automatización funcionando perfectamente\n#Éxito #IngresosPasivos`;

  return await postTweet(text);
}

/**
 * Obtener tweets recientes
 */
export async function getRecentTweets(maxResults: number = 10) {
  try {
    const response = await axios.get(`${TWITTER_API}/users/me/tweets`, {
      headers: {
        Authorization: `Bearer ${credentials.twitter.bearerToken}`,
      },
      params: {
        max_results: maxResults,
        'tweet.fields': 'created_at,public_metrics',
      },
    });

    return response.data.data || [];
  } catch (error) {
    console.error('❌ Error obteniendo tweets recientes:', error);
    return [];
  }
}

/**
 * Obtener estadísticas de tweets
 */
export async function getTweetMetrics() {
  try {
    const tweets = await getRecentTweets(100);
    
    const totalLikes = tweets.reduce((sum: number, tweet: any) => sum + (tweet.public_metrics?.like_count || 0), 0);
    const totalRetweets = tweets.reduce((sum: number, tweet: any) => sum + (tweet.public_metrics?.retweet_count || 0), 0);
    const totalReplies = tweets.reduce((sum: number, tweet: any) => sum + (tweet.public_metrics?.reply_count || 0), 0);

    return {
      totalTweets: tweets.length,
      totalLikes,
      totalRetweets,
      totalReplies,
      averageLikes: tweets.length > 0 ? totalLikes / tweets.length : 0,
      averageRetweets: tweets.length > 0 ? totalRetweets / tweets.length : 0,
    };
  } catch (error) {
    console.error('❌ Error obteniendo métricas de tweets:', error);
    return null;
  }
}

export default {
  postTweet,
  postWorkflowResult,
  postDailySummary,
  postMilestoneAnnouncement,
  getRecentTweets,
  getTweetMetrics,
};
