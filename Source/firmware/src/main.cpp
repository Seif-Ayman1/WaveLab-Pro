#include <Arduino.h>
#include <WiFi.h>
#include "esp_wifi.h"
#include "ping/ping_sock.h"
#include "mbedtls/base64.h"
#if !CONFIG_ESP32_WIFI_CSI_ENABLED
#error Build with CSI enabled
#endif

// ESP32 classic, 20 MHz LLTF. No network credentials in flash.
struct Packet {
  uint32_t ms;
  int rssi,channel;
  int8_t iq[128];
};
static QueueHandle_t samples;
static uint8_t ap[6];
static esp_ping_handle_t pingHandle;
static bool active=false;
static uint32_t lastReady=0, lastFrame=0, lastHost=0;
static char command[192];
static size_t used=0;

static void receiveCSI(void*, wifi_csi_info_t *p) {
  if(!p || !p->buf || p->len != 128 || memcmp(ap,p->mac,6) ||
     p->rx_ctrl.cwb || p->rx_ctrl.rx_state) return;
  static uint32_t previous=0;
  uint32_t now=millis();
  if(now-previous<50) return; // limit USB traffic
  Packet s;
  s.ms=now; s.channel=p->rx_ctrl.channel; s.rssi=p->rx_ctrl.rssi;
  memcpy(s.iq,p->buf,128);
  previous=now;
  xQueueSend(samples,&s,0);
}
static bool decode(const char *str, char *dest,size_t limit) {
  size_t n=0;
  if (mbedtls_base64_decode((unsigned char*)dest,limit,&n,
      (const unsigned char*)str,strlen(str))!=0 || n>limit) return false;
  dest[n]=0;
  return strlen(dest)==n;
}
static void resetRadio(const char *reason) {
  Serial.println(reason);
  Serial.flush();
  delay(200);
  ESP.restart();
}
static void connectToAP(char *arg){
  char ssid[33]={}, key[65]={};
  char *sep=strchr(arg,',');
  if(!sep){Serial.println("WP1,BAD");return;}
  *sep++=0;
  if(!decode(arg,ssid,32)||!ssid[0]||!decode(sep,key,64)){
    Serial.println("WP1,BAD");return;
  }
  Serial.println("WP1,JOINING");
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);
  WiFi.setSleep(false);
  if(esp_wifi_set_bandwidth(WIFI_IF_STA,WIFI_BW_HT20)!=ESP_OK) return resetRadio("WP1,CONFIG");
  WiFi.begin(ssid,key);
  memset(key,0,sizeof(key));
  memset(command,0,sizeof(command));
  uint32_t start=millis();
  while(WiFi.status()!=WL_CONNECTED && millis()-start<20000) delay(50);
  if(WiFi.status()!=WL_CONNECTED) return resetRadio("WP1,NO_WIFI");
  wifi_ap_record_t record{};
  if(esp_wifi_sta_get_ap_info(&record)!=ESP_OK) return resetRadio("WP1,NO_WIFI");
  memcpy(ap,record.bssid,6);
  wifi_csi_config_t c{};
  c.lltf_en=true;
  c.htltf_en=false;
  c.stbc_htltf2_en=false;
  c.ltf_merge_en=false;
  c.channel_filter_en=true;
  c.manu_scale=false;
  if(esp_wifi_set_csi_config(&c)!=ESP_OK ||
     esp_wifi_set_csi_rx_cb(receiveCSI,nullptr)!=ESP_OK ||
     esp_wifi_set_csi(true)!=ESP_OK) return resetRadio("WP1,CONFIG");
  esp_ping_config_t cfg=ESP_PING_DEFAULT_CONFIG();
  cfg.target_addr.type=ESP_IPADDR_TYPE_V4;
  cfg.target_addr.u_addr.ip4.addr=(uint32_t)WiFi.gatewayIP();
  cfg.count=0; cfg.interval_ms=90; cfg.timeout_ms=80; cfg.data_size=8;
  esp_ping_callbacks_t callbacks{};
  if(esp_ping_new_session(&cfg,&callbacks,&pingHandle)!=ESP_OK ||
     esp_ping_start(pingHandle)!=ESP_OK) return resetRadio("WP1,PING");
  active=true;
  lastFrame=lastHost=millis();
  Serial.println("WP1,LINK");
}
void setup(){
  Serial.begin(115200);
  samples=xQueueCreate(12,sizeof(Packet));
  if(!samples) return resetRadio("WP1,CONFIG");
}
void loop(){
  while(Serial.available()){
    char ch=Serial.read();
    if(ch=='\n'){
      command[used]=0;
      if(!strcmp(command,"WP1,STOP")) return resetRadio("WP1,BYE");
      if(!strcmp(command,"WP1,KEEP")) lastHost=millis();
      if(!active && !strncmp(command,"WP1,JOIN,",9)) connectToAP(command+9);
      used=0;
    }else if(ch!='\r' && used<sizeof(command)-1) command[used++]=ch;
  }
  if(!active){
    if(millis()-lastReady>=800){Serial.println("WP1,READY");lastReady=millis();}
    delay(5); return;
  }
  if(WiFi.status()!=WL_CONNECTED) return resetRadio("WP1,LOST");
  if(millis()-lastHost>30000) return resetRadio("WP1,BYE");
  Packet s;
  if(xQueueReceive(samples,&s,pdMS_TO_TICKS(10))==pdTRUE){
    // Order -26..-2, +2..+26. Always skip the possibly invalid first word.
    char out[310];
    int n=snprintf(out,sizeof(out),"WP1,D,%lu,%d,%d",(unsigned long)s.ms,s.rssi,s.channel);
    for(int k=-26;k<=26;k++){
      if(abs(k)<2) continue;
      int i=2*((k+64)%64);
      int a=s.iq[i], b=s.iq[i+1];
      n+=snprintf(out+n,sizeof(out)-n,",%d",(int)lroundf(sqrtf(a*a+b*b)));
    }
    Serial.println(out);
    lastFrame=millis();
  }
  if(millis()-lastFrame>6000) return resetRadio("WP1,NO_CSI");
}
