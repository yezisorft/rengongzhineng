package com.agri.platform.config;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.*;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.method.HandlerTypePredicate;
import org.springframework.web.servlet.config.annotation.*;

@Configuration
@Profile("demo")
public class DemoConfiguration implements WebMvcConfigurer {
    @Override
    public void configurePathMatch(PathMatchConfigurer config) {
        config.addPathPrefix("/api", HandlerTypePredicate.forBasePackage("com.agri.platform.controller"));
    }

    @Override
    public void addViewControllers(ViewControllerRegistry routes) {
        routes.addViewController("/").setViewName("forward:/index.html");
        for (String page : ("login register home hub ich-foods farmer buyer expert bank admin market product finance-products finance "
                + "expert-help knowledge question reserve cart order profile role-application address original").split(" ")) {
            routes.addViewController("/" + page + "/**").setViewName("forward:/index.html");
        }
    }

    @Bean
    @Order(5)
    ApplicationRunner initializeExamples(JdbcTemplate db, TransactionTemplate tx) {
        return args -> tx.executeWithoutResult(status -> {
            if (db.queryForObject("select count(*) from demo_version", Integer.class) > 0) return;
            ResourceDatabasePopulator seed = new ResourceDatabasePopulator(new ClassPathResource("sql/demo-seed.sql"));
            seed.setSqlScriptEncoding("UTF-8");
            seed.execute(db.getDataSource());
            db.update("UPDATE tb_user SET password=? WHERE password='local-demo'",
                    new BCryptPasswordEncoder().encode("ShianDemo26"));
        });
    }
}
