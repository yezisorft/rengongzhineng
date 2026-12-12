package com.agri.platform;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableScheduling;
import com.agri.platform.config.TurnstileProperties;
import com.agri.platform.config.AlipayProperties;
import com.agri.platform.config.SiliconFlowProperties;

/**
 * 农产品融销一体平台 - 主启动类
 */
@SpringBootApplication
@MapperScan("com.agri.platform.mapper")
@EnableConfigurationProperties({TurnstileProperties.class, AlipayProperties.class, SiliconFlowProperties.class})
@EnableScheduling
public class PlatformApplication {

    public static void main(String[] args) {
        var context = SpringApplication.run(PlatformApplication.class, args);
        System.out.println("\n========================================");
        System.out.println("农产品融销一体平台 - 后端启动成功！");
        System.out.println("访问地址: http://127.0.0.1:" + context.getEnvironment().getProperty("local.server.port") + "");
        System.out.println("========================================\n");
    }
}
